import { randomUUID } from "node:crypto";
import * as path from "node:path";
import { Readable } from "node:stream";

import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";
import * as projectsRepo from "@/server/db/repositories/projects";
import * as userImagesRepo from "@/server/db/repositories/user-images";
import { type UserImageRow } from "@/server/db/types";
import { BadRequestError, NotFoundError } from "@/server/http/errors";

import {
  extensionForMime,
  matchesDeclaredMime,
  USER_IMAGE_ALLOWED_MIME_TYPES,
  USER_IMAGE_MAX_BYTES,
} from "./user-images.constants";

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
  return getAppwriteStorageBucket();
}

export async function listForUser(userId: string): Promise<UserImageRow[]> {
  return userImagesRepo.listForUser(userId);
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

  const uploadBody = file.buffer.length > 0 ? file.buffer : null;

  if (!uploadBody) {
    throw new BadRequestError("Empty upload");
  }

  if (!matchesDeclaredMime(uploadBody, mime)) {
    throw new BadRequestError("Unsupported image type");
  }

  const displayName = sanitizeDisplayName(file.originalname);
  const storageFileId = ID.unique();
  const fileName = `${userId}/${randomUUID()}.${ext}`;

  try {
    await getServerStorage().createFile({
      bucketId: getStorageBucket(),
      fileId: storageFileId,
      file: InputFile.fromBuffer(uploadBody, fileName),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";

    throw new Error(`Failed to upload image: ${message}`);
  }

  try {
    return await userImagesRepo.insert({
      userId,
      displayName,
      storageFileId,
      mimeType: mime,
      sizeBytes: file.size,
      widthPx: null,
      heightPx: null,
    });
  } catch (error) {
    await getServerStorage()
      .deleteFile({ bucketId: getStorageBucket(), fileId: storageFileId })
      .catch(() => undefined);

    throw error;
  }
}

export async function updateDisplayName(userId: string, imageId: string, displayName: string): Promise<UserImageRow> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError("Image not found");
  }

  const nextName = displayName.trim().slice(0, 255);

  if (nextName.length === 0) {
    throw new BadRequestError("displayName must not be empty");
  }

  return userImagesRepo.updateDisplayName(imageId, nextName);
}

export async function remove(userId: string, imageId: string): Promise<void> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError("Image not found");
  }

  await userImagesRepo.remove(imageId);
  await projectsRepo.clearPosterBackgroundImageReferences(imageId);

  await getServerStorage()
    .deleteFile({ bucketId: getStorageBucket(), fileId: row.storageFileId })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[user-images] Failed to delete storage file ${row.storageFileId}: ${message}`);
    });
}

async function downloadBuffer(storageFileId: string): Promise<Buffer> {
  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getStorageBucket(),
    fileId: storageFileId,
  });

  return Buffer.from(arrayBuffer);
}

export async function getFileStreamForOwner(
  userId: string,
  imageId: string,
): Promise<{ mimeType: string; sizeBytes: number; stream: Readable }> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError("Image not found");
  }

  const buffer = await downloadBuffer(row.storageFileId);

  return { stream: Readable.from(buffer), mimeType: row.mimeType, sizeBytes: row.sizeBytes };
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

  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    return null;
  }

  try {
    const buffer = await downloadBuffer(row.storageFileId);

    return { buffer, mimeType: row.mimeType };
  } catch {
    console.warn(`[user-images] storage file missing for export: ${row.storageFileId}`);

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
