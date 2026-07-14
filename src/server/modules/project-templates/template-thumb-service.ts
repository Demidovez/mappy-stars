import { Readable } from "node:stream";

import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";
import { NotFoundError } from "@/server/http/errors";
import { renderProjectRasterPng } from "@/server/modules/projects/project-thumb-service";
import {
  generateThumbFromBuffer,
  TEMPLATE_PREVIEW_MAX_EDGE_PX,
  TEMPLATE_THUMB_MAX_EDGE_PX,
} from "@/server/modules/user-images/thumb-generator";
import { API_ERROR } from "@/shared/lib/error-codes";

import type { ProjectRow, ProjectTemplateRow } from "@/server/db/types";

export type TemplateImageStorageFileIds = {
  previewStorageFileId: string;
  thumbStorageFileId: string;
};

async function deleteStorageFile(storageFileId: string): Promise<void> {
  await getServerStorage()
    .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[project-template-images] Failed to delete storage file ${storageFileId}: ${message}`);
    });
}

async function uploadTemplateImage(templateId: string, buffer: Buffer, suffix: "" | "-preview"): Promise<string> {
  const storageFileId = ID.unique();

  await getServerStorage().createFile({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
    file: InputFile.fromBuffer(buffer, `templates/${templateId}${suffix}.webp`),
  });

  return storageFileId;
}

function toRenderableProjectRow(template: ProjectTemplateRow, ownerId: string): ProjectRow {
  return {
    id: template.sourceProjectId,
    name: template.name,
    ownerId,
    guestTokenHash: null,
    guestTokenExpiresAt: null,
    config: template.config,
    thumbStorageFileId: null,
    thumbContentSignature: null,
    lastSavedAt: null,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  };
}

async function downloadStorageBuffer(storageFileId: string): Promise<Buffer> {
  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
  });

  return Buffer.from(arrayBuffer);
}

export async function generateTemplateImageStorageFileIds(
  template: ProjectTemplateRow,
  ownerId: string,
): Promise<TemplateImageStorageFileIds> {
  const projectRow = toRenderableProjectRow(template, ownerId);
  const pngBuffer = await renderProjectRasterPng(projectRow, TEMPLATE_PREVIEW_MAX_EDGE_PX);

  const [preview, thumb] = await Promise.all([
    generateThumbFromBuffer(pngBuffer, { maxEdgePx: TEMPLATE_PREVIEW_MAX_EDGE_PX }),
    generateThumbFromBuffer(pngBuffer, { maxEdgePx: TEMPLATE_THUMB_MAX_EDGE_PX }),
  ]);

  const [previewStorageFileId, thumbStorageFileId] = await Promise.all([
    uploadTemplateImage(template.id, preview.buffer, "-preview"),
    uploadTemplateImage(template.id, thumb.buffer, ""),
  ]);

  return { previewStorageFileId, thumbStorageFileId };
}

export async function replaceTemplateImages(
  template: ProjectTemplateRow,
  ownerId: string,
): Promise<TemplateImageStorageFileIds> {
  const nextIds = await generateTemplateImageStorageFileIds(template, ownerId);
  const previousPreviewStorageFileId = template.previewStorageFileId;
  const previousThumbStorageFileId = template.thumbStorageFileId;

  if (previousPreviewStorageFileId && previousPreviewStorageFileId !== nextIds.previewStorageFileId) {
    await deleteStorageFile(previousPreviewStorageFileId);
  }

  if (previousThumbStorageFileId && previousThumbStorageFileId !== nextIds.thumbStorageFileId) {
    await deleteStorageFile(previousThumbStorageFileId);
  }

  return nextIds;
}

export async function getTemplateThumbStream(
  template: ProjectTemplateRow,
): Promise<{ etag: string; mimeType: string; stream: Readable }> {
  if (!template.thumbStorageFileId) {
    throw new NotFoundError(API_ERROR.PROJECT_TEMPLATE_NOT_FOUND);
  }

  const buffer = await downloadStorageBuffer(template.thumbStorageFileId);

  return {
    stream: Readable.from(buffer),
    mimeType: "image/webp",
    etag: `W/"template-thumb-${template.id}-${template.updatedAt.getTime()}"`,
  };
}

export async function getTemplatePreviewStream(
  template: ProjectTemplateRow,
): Promise<{ etag: string; mimeType: string; stream: Readable }> {
  if (template.previewStorageFileId) {
    const buffer = await downloadStorageBuffer(template.previewStorageFileId);

    return {
      stream: Readable.from(buffer),
      mimeType: "image/webp",
      etag: `W/"template-preview-${template.id}-${template.updatedAt.getTime()}"`,
    };
  }

  return getTemplateThumbStream(template);
}

export async function deleteTemplateImageStorageFile(storageFileId: null | string): Promise<void> {
  if (!storageFileId) {
    return;
  }

  await deleteStorageFile(storageFileId);
}
