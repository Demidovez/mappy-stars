import { randomUUID } from "node:crypto";
import { createReadStream, promises as fs } from "node:fs";
import * as path from "node:path";

import { and, desc, eq } from "drizzle-orm";

import { getEnv } from "@/server/config/env";
import { db } from "@/server/db";
import { type UserImageRow, userImages } from "@/server/db/schema";
import { BadRequestError, NotFoundError } from "@/server/http/errors";

import { extensionForMime, USER_IMAGE_ALLOWED_MIME_TYPES, USER_IMAGE_MAX_BYTES } from "./user-images.constants";

import type { Readable } from "node:stream";

/** Minimal shape of a multipart upload (replaces Express.Multer.File). */
export interface UploadFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
  path?: string;
}

function sanitizeDisplayName(originalName: string): string {
  const base = path.basename(originalName).trim();
  const withoutExt = base.replace(/\.[^.]+$/, "");
  const forbidden = new Set(["<", ">", ":", '"', "/", "\\", "|", "?", "*"]);

  const cleaned = [...withoutExt]
    .map((ch) => {
      const code = ch.charCodeAt(0);

      if (code < 32 || code === 127 || forbidden.has(ch)) {
        return "_";
      }

      return ch;
    })
    .join("")
    .slice(0, 200);

  return cleaned.length > 0 ? cleaned : "Image";
}

function getUploadsRoot(): string {
  const raw = getEnv("USER_UPLOADS_DIR")?.trim();
  const root = raw && raw.length > 0 ? raw : path.join(process.cwd(), "data", "user-uploads");

  return path.resolve(root);
}

function userDir(userId: string): string {
  return path.join(getUploadsRoot(), userId);
}

function filePath(userId: string, storageFileName: string): string {
  return path.join(userDir(userId), storageFileName);
}

async function ensureUserDir(userId: string): Promise<void> {
  await fs.mkdir(userDir(userId), { recursive: true });
}

export async function listForUser(userId: string): Promise<UserImageRow[]> {
  return db.query.userImages.findMany({
    where: eq(userImages.userId, userId),
    orderBy: desc(userImages.createdAt),
  });
}

export async function createFromUpload(userId: string, file: UploadFile): Promise<UserImageRow> {
  const mime = file.mimetype.toLowerCase();

  if (!USER_IMAGE_ALLOWED_MIME_TYPES.has(mime)) {
    throw new BadRequestError("Unsupported image type");
  }

  const ext = extensionForMime(mime);

  if (!ext) {
    throw new BadRequestError("Unsupported image type");
  }

  if (file.size > USER_IMAGE_MAX_BYTES) {
    throw new BadRequestError(`Image must be at most ${USER_IMAGE_MAX_BYTES / (1024 * 1024)} MB`);
  }

  const storageFileName = `${randomUUID()}.${ext}`;
  const displayName = sanitizeDisplayName(file.originalname);

  await ensureUserDir(userId);

  const absolutePath = filePath(userId, storageFileName);

  if (file.buffer.length > 0) {
    await fs.writeFile(absolutePath, file.buffer);
  } else if (file.path) {
    await fs.copyFile(file.path, absolutePath);
  } else {
    throw new BadRequestError("Empty upload");
  }

  const [row] = await db
    .insert(userImages)
    .values({
      userId,
      displayName,
      storageFileName,
      mimeType: mime,
      sizeBytes: file.size,
      widthPx: null,
      heightPx: null,
    })
    .returning();

  if (row === undefined) {
    throw new Error("Failed to create image record");
  }

  return row;
}

export async function updateDisplayName(userId: string, imageId: string, displayName: string): Promise<UserImageRow> {
  const row = await db.query.userImages.findFirst({
    where: and(eq(userImages.id, imageId), eq(userImages.userId, userId)),
  });

  if (!row) {
    throw new NotFoundError("Image not found");
  }

  const nextName = displayName.trim().slice(0, 255);

  if (nextName.length === 0) {
    throw new BadRequestError("displayName must not be empty");
  }

  const [updated] = await db
    .update(userImages)
    .set({ displayName: nextName, updatedAt: new Date() })
    .where(eq(userImages.id, imageId))
    .returning();

  if (updated === undefined) {
    throw new Error("Failed to update image record");
  }

  return updated;
}

export async function remove(userId: string, imageId: string): Promise<void> {
  const row = await db.query.userImages.findFirst({
    where: and(eq(userImages.id, imageId), eq(userImages.userId, userId)),
  });

  if (!row) {
    throw new NotFoundError("Image not found");
  }

  const absolutePath = filePath(userId, row.storageFileName);

  await db.delete(userImages).where(eq(userImages.id, imageId));

  try {
    await fs.unlink(absolutePath);
  } catch (err: unknown) {
    const code = err && typeof err === "object" && "code" in err ? (err as { code: string }).code : "";

    if (code !== "ENOENT") {
      console.warn(`[user-images] Failed to delete file ${absolutePath}: ${String(err)}`);
    }
  }
}

export async function getFileStreamForOwner(
  userId: string,
  imageId: string,
): Promise<{ mimeType: string; sizeBytes: number; stream: Readable }> {
  const row = await db.query.userImages.findFirst({
    where: and(eq(userImages.id, imageId), eq(userImages.userId, userId)),
  });

  if (!row) {
    throw new NotFoundError("Image not found");
  }

  const absolutePath = filePath(userId, row.storageFileName);

  try {
    await fs.access(absolutePath);
  } catch {
    throw new NotFoundError("Image file missing");
  }

  const stream = createReadStream(absolutePath);

  return { stream, mimeType: row.mimeType, sizeBytes: row.sizeBytes };
}

/**
 * Read gallery file bytes for server-side export (no HTTP).
 * Returns null if missing row, file, or wrong owner.
 */
export async function readFileBufferForOwner(
  userId: string,
  imageId: string,
): Promise<null | { buffer: Buffer; mimeType: string }> {
  if (!imageId.trim()) {
    return null;
  }

  const row = await db.query.userImages.findFirst({
    where: and(eq(userImages.id, imageId), eq(userImages.userId, userId)),
  });

  if (!row) {
    return null;
  }

  const absolutePath = filePath(userId, row.storageFileName);

  try {
    const buffer = await fs.readFile(absolutePath);

    return { buffer, mimeType: row.mimeType };
  } catch (err: unknown) {
    const code = err && typeof err === "object" && "code" in err ? (err as { code: string }).code : "";

    if (code === "ENOENT") {
      console.warn(`[user-images] file missing for export: ${absolutePath}`);
    } else {
      console.warn(`[user-images] failed to read for export: ${String(err)}`);
    }

    return null;
  }
}

export function serializeUserImage(row: UserImageRow) {
  return {
    id: row.id,
    displayName: row.displayName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    widthPx: row.widthPx,
    heightPx: row.heightPx,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
