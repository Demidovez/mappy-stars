import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";

import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";
import * as projectsRepo from "@/server/db/repositories/projects";
import * as userImagesRepo from "@/server/db/repositories/user-images";
import { type UserImageRow } from "@/server/db/types";
import { BadRequestError, NotFoundError } from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import {
  sendGalleryHighCountAlert,
  sendGalleryLargeUploadAlert,
} from "@/server/modules/notifications/notifications-service";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/error-codes";
import { shouldUseOriginalSvgForGalleryPreview } from "@/shared/lib/gallery-svg-preview";
import {
  isValidDisplayNameBasename,
  sanitizeDisplayNameBasename,
  sanitizeDisplayNameFromUpload,
} from "@/shared/lib/sanitize-display-name";

import { sanitizeSvgBuffer } from "./sanitize-svg";
import { generateThumbFromBuffer, readRasterPixelCount, resolveThumbMaxEdgePx } from "./thumb-generator";
import { assertGalleryUploadAllowed } from "./upload-validation";
import { USER_IMAGE_HIGH_COUNT_ALERT_THRESHOLD, USER_IMAGE_LARGE_UPLOAD_ALERT_BYTES } from "./user-images-limits";
import { USER_IMAGE_MAX_PIXELS } from "./user-images.constants";

/** Minimal shape of a multipart upload (replaces Express.Multer.File). */
export interface UploadFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
  path?: string;
}

function getStorageBucket(): string {
  return getAppwriteStorageBucket();
}

async function deleteStorageFile(storageFileId: string): Promise<void> {
  await getServerStorage()
    .deleteFile({ bucketId: getStorageBucket(), fileId: storageFileId })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[user-images] Failed to delete storage file ${storageFileId}: ${message}`);
    });
}

async function uploadBufferToStorage(userId: string, storagePath: string, buffer: Buffer): Promise<string> {
  const storageFileId = ID.unique();

  await getServerStorage().createFile({
    bucketId: getStorageBucket(),
    fileId: storageFileId,
    file: InputFile.fromBuffer(buffer, `${userId}/${storagePath}`),
  });

  return storageFileId;
}

async function downloadBuffer(storageFileId: string): Promise<Buffer> {
  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getStorageBucket(),
    fileId: storageFileId,
  });

  return Buffer.from(arrayBuffer);
}

function scheduleGalleryAlerts(input: {
  displayName: string;
  email: string;
  fileName: string;
  newCount: number;
  previousCount: number;
  sizeBytes: number;
  subscriptionTier: string;
  userId: string;
}): void {
  const tasks: Array<Promise<void>> = [];

  if (input.sizeBytes > USER_IMAGE_LARGE_UPLOAD_ALERT_BYTES) {
    tasks.push(
      sendGalleryLargeUploadAlert({
        displayName: input.displayName,
        email: input.email,
        fileName: input.fileName,
        sizeBytes: input.sizeBytes,
        subscriptionTier: input.subscriptionTier,
        userId: input.userId,
      }),
    );
  }

  if (
    input.previousCount <= USER_IMAGE_HIGH_COUNT_ALERT_THRESHOLD &&
    input.newCount > USER_IMAGE_HIGH_COUNT_ALERT_THRESHOLD
  ) {
    tasks.push(
      sendGalleryHighCountAlert({
        count: input.newCount,
        email: input.email,
        subscriptionTier: input.subscriptionTier,
        userId: input.userId,
      }),
    );
  }

  if (tasks.length === 0) {
    return;
  }

  void Promise.all(tasks).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);

    console.warn(`[user-images] gallery alert delivery failed: ${message}`);
  });
}

/**
 * Reject raster decompression bombs before we decode or store them. Byte-size
 * limits don't catch a highly-compressed huge-resolution image; both the thumb
 * pipeline and the poster raster (resvg) would allocate ~4 bytes/pixel and OOM
 * the container. SVGs have no meaningful pixel count and are guarded separately
 * by sanitization + byte size, so they're skipped here.
 */
async function assertRasterWithinPixelLimit(uploadBody: Buffer, mime: string): Promise<void> {
  if (mime === "image/svg+xml") {
    return;
  }

  const pixelCount = await readRasterPixelCount(uploadBody);

  if (pixelCount !== null && pixelCount > USER_IMAGE_MAX_PIXELS) {
    throw new BadRequestError(API_ERROR.IMAGE_DIMENSIONS_TOO_LARGE, {
      params: { maxMp: Math.round(USER_IMAGE_MAX_PIXELS / 1_000_000) },
    });
  }
}

async function tryGenerateUploadThumb(
  userId: string,
  uploadBody: Buffer,
  mime: string,
  sizeBytes: number,
): Promise<{ heightPx: null | number; thumbStorageFileId: null | string; widthPx: null | number }> {
  if (shouldUseOriginalSvgForGalleryPreview(mime, sizeBytes)) {
    return { thumbStorageFileId: null, widthPx: null, heightPx: null };
  }

  try {
    const thumb = await generateThumbFromBuffer(uploadBody, { maxEdgePx: resolveThumbMaxEdgePx(mime) });

    return {
      widthPx: thumb.widthPx > 0 ? thumb.widthPx : null,
      heightPx: thumb.heightPx > 0 ? thumb.heightPx : null,
      thumbStorageFileId: await uploadBufferToStorage(userId, `thumbs/${randomUUID()}.webp`, thumb.buffer),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Thumb generation failed";

    console.warn(`[user-images] thumb generation failed, continuing without thumb: ${message}`);

    return { thumbStorageFileId: null, widthPx: null, heightPx: null };
  }
}

async function deleteUploadFiles(storageFileId: string, thumbStorageFileId: null | string): Promise<void> {
  await deleteStorageFile(storageFileId);

  if (thumbStorageFileId) {
    await deleteStorageFile(thumbStorageFileId);
  }
}

export async function listForUser(userId: string): Promise<UserImageRow[]> {
  return userImagesRepo.listForUser(userId);
}

export async function createFromUpload(userId: string, file: UploadFile): Promise<UserImageRow> {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.USER_NOT_FOUND);
  }

  // Serialize per user so parallel uploads can't each read an under-limit count and
  // both insert (TOCTOU gallery-limit bypass). Holds the lock across the upload so the
  // count re-check reflects any in-flight upload by the same user.
  return withKeyedLock(`image-quota:${userId}`, async () => {
    const tier = user.subscriptionTier;
    const previousCount = await userImagesRepo.countForUser(userId);

    const {
      ext,
      mime,
      uploadBody: rawBody,
    } = assertGalleryUploadAllowed({
      file,
      imageCount: previousCount,
      tier,
    });

    // Strip scripts/handlers from SVGs before storing so what we serve is inert (M2).
    // SVG stays allowed — only active content is removed.
    let uploadBody = rawBody;

    if (mime === "image/svg+xml") {
      const sanitized = sanitizeSvgBuffer(rawBody);

      if (!sanitized) {
        throw new BadRequestError(API_ERROR.IMAGE_UNSUPPORTED_TYPE);
      }

      uploadBody = sanitized;
    }

    // Reject raster pixel-bombs before decoding/storing (byte-size limits miss them).
    await assertRasterWithinPixelLimit(uploadBody, mime);

    const displayName = sanitizeDisplayNameFromUpload(file.originalname);
    const storageFileId = ID.unique();
    const fileName = `${userId}/${randomUUID()}.${ext}`;

    const { heightPx, thumbStorageFileId, widthPx } = await tryGenerateUploadThumb(
      userId,
      uploadBody,
      mime,
      uploadBody.length,
    );

    try {
      await getServerStorage().createFile({
        bucketId: getStorageBucket(),
        fileId: storageFileId,
        file: InputFile.fromBuffer(uploadBody, fileName),
      });
    } catch (error) {
      if (thumbStorageFileId) {
        await deleteStorageFile(thumbStorageFileId);
      }

      const message = error instanceof Error ? error.message : "Upload failed";

      throw new BadRequestError(API_ERROR.IMAGE_UPLOAD_FAILED, {
        detail: `Failed to upload image: ${message}`,
      });
    }

    try {
      const row = await userImagesRepo.insert({
        userId,
        displayName,
        storageFileId,
        thumbStorageFileId,
        mimeType: mime,
        sizeBytes: file.size,
        widthPx,
        heightPx,
      });

      if (thumbStorageFileId && !row.thumbStorageFileId) {
        await deleteStorageFile(thumbStorageFileId);
      }

      scheduleGalleryAlerts({
        userId,
        email: user.email,
        displayName: user.displayName ?? displayName,
        subscriptionTier: tier,
        fileName: `${displayName}.${ext}`,
        sizeBytes: file.size,
        previousCount,
        newCount: previousCount + 1,
      });

      return row;
    } catch (error) {
      await deleteUploadFiles(storageFileId, thumbStorageFileId);

      throw error;
    }
  });
}

export async function updateDisplayName(userId: string, imageId: string, displayName: string): Promise<UserImageRow> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError(API_ERROR.IMAGE_NOT_FOUND);
  }

  if (!isValidDisplayNameBasename(displayName)) {
    throw new BadRequestError(API_ERROR.IMAGE_DISPLAY_NAME_INVALID);
  }

  const nextName = sanitizeDisplayNameBasename(displayName).slice(0, 255);

  if (nextName.length === 0) {
    throw new BadRequestError(API_ERROR.IMAGE_DISPLAY_NAME_EMPTY);
  }

  return userImagesRepo.updateDisplayName(imageId, nextName);
}

export async function remove(userId: string, imageId: string): Promise<void> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError(API_ERROR.IMAGE_NOT_FOUND);
  }

  await userImagesRepo.remove(imageId);
  await projectsRepo.clearImageReferencesForOwner(userId, imageId);

  await deleteStorageFile(row.storageFileId);

  if (row.thumbStorageFileId) {
    await deleteStorageFile(row.thumbStorageFileId);
  }
}

async function ensureThumbStorageFileId(userId: string, row: UserImageRow): Promise<string> {
  if (row.thumbStorageFileId) {
    return row.thumbStorageFileId;
  }

  const originalBuffer = await downloadBuffer(row.storageFileId);
  const thumb = await generateThumbFromBuffer(originalBuffer, { maxEdgePx: resolveThumbMaxEdgePx(row.mimeType) });
  const thumbStorageFileId = await uploadBufferToStorage(userId, `thumbs/${randomUUID()}.webp`, thumb.buffer);

  await userImagesRepo.updateThumbStorageFileId(row.id, thumbStorageFileId);

  return thumbStorageFileId;
}

export async function getFileStreamForOwner(
  userId: string,
  imageId: string,
): Promise<{ mimeType: string; sizeBytes: number; stream: Readable }> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError(API_ERROR.IMAGE_NOT_FOUND);
  }

  const buffer = await downloadBuffer(row.storageFileId);

  return { stream: Readable.from(buffer), mimeType: row.mimeType, sizeBytes: row.sizeBytes };
}

export async function getThumbStreamForOwner(
  userId: string,
  imageId: string,
): Promise<{ etag: string; mimeType: string; stream: Readable }> {
  const row = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!row) {
    throw new NotFoundError(API_ERROR.IMAGE_NOT_FOUND);
  }

  if (shouldUseOriginalSvgForGalleryPreview(row.mimeType, row.sizeBytes)) {
    const originalBuffer = await downloadBuffer(row.storageFileId);

    return {
      stream: Readable.from(originalBuffer),
      mimeType: row.mimeType,
      etag: `W/"file-${row.storageFileId}"`,
    };
  }

  if (row.thumbStorageFileId) {
    try {
      const buffer = await downloadBuffer(row.thumbStorageFileId);

      return {
        stream: Readable.from(buffer),
        mimeType: "image/webp",
        etag: `W/"thumb-${row.thumbStorageFileId}"`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[user-images] stored thumb missing for ${imageId}, will retry or fall back: ${message}`);
    }
  }

  try {
    const thumbStorageFileId = await ensureThumbStorageFileId(userId, row);
    const buffer = await downloadBuffer(thumbStorageFileId);

    return {
      stream: Readable.from(buffer),
      mimeType: "image/webp",
      etag: `W/"thumb-${thumbStorageFileId}"`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.warn(`[user-images] thumb unavailable for ${imageId}, serving original: ${message}`);
  }

  const originalBuffer = await downloadBuffer(row.storageFileId);

  return {
    stream: Readable.from(originalBuffer),
    mimeType: row.mimeType,
    etag: `W/"file-${row.storageFileId}"`,
  };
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
