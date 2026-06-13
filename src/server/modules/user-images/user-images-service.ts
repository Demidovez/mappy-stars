import { randomUUID } from "node:crypto";
import * as path from "node:path";
import { Readable } from "node:stream";

import { and, desc, eq } from "drizzle-orm";

import { requireEnv } from "@/server/config/env";
import { db } from "@/server/db";
import { type UserImageRow, userImages } from "@/server/db/schema";
import { BadRequestError, NotFoundError } from "@/server/http/errors";
import { getSupabaseAdminClient } from "@/server/supabase/client";

import { extensionForMime, USER_IMAGE_ALLOWED_MIME_TYPES, USER_IMAGE_MAX_BYTES } from "./user-images.constants";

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

function getStorageBucket(): string {
  return requireEnv("SUPABASE_STORAGE_BUCKET");
}

function storageObjectPath(userId: string, ext: string): string {
  return `${userId}/${randomUUID()}.${ext}`;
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

  const storageFileName = storageObjectPath(userId, ext);
  const displayName = sanitizeDisplayName(file.originalname);
  const uploadBody = file.buffer.length > 0 ? file.buffer : null;

  if (!uploadBody) {
    throw new BadRequestError("Empty upload");
  }

  const storage = getSupabaseAdminClient().storage.from(getStorageBucket());

  const upload = await storage.upload(storageFileName, uploadBody, {
    contentType: mime,
    upsert: false,
  });

  if (upload.error) {
    throw new Error(`Failed to upload image: ${upload.error.message}`);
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
    await storage.remove([storageFileName]);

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

  await db.delete(userImages).where(eq(userImages.id, imageId));

  const { error } = await getSupabaseAdminClient().storage.from(getStorageBucket()).remove([row.storageFileName]);

  if (error) {
    console.warn(`[user-images] Failed to delete storage object ${row.storageFileName}: ${error.message}`);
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

  const { data, error } = await getSupabaseAdminClient().storage.from(getStorageBucket()).download(row.storageFileName);

  if (error) {
    throw new NotFoundError("Image file missing");
  }

  const stream = Readable.from(data.stream() as AsyncIterable<Uint8Array>);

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

  const { data, error } = await getSupabaseAdminClient().storage.from(getStorageBucket()).download(row.storageFileName);

  if (error) {
    console.warn(`[user-images] storage object missing for export: ${row.storageFileName}`);

    return null;
  }

  const buffer = Buffer.from(await data.arrayBuffer());

  return { buffer, mimeType: row.mimeType };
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
