import { Readable } from "node:stream";

import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";
import { NotFoundError } from "@/server/http/errors";
import { renderProjectThumbPng } from "@/server/modules/projects/project-thumb-service";
import { generateThumbFromBuffer, PROJECT_THUMB_WEBP_MAX_EDGE_PX } from "@/server/modules/user-images/thumb-generator";
import { API_ERROR } from "@/shared/lib/error-codes";

import type { ProjectRow, ProjectTemplateRow } from "@/server/db/types";

async function deleteStorageFile(storageFileId: string): Promise<void> {
  await getServerStorage()
    .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[project-template-thumb] Failed to delete storage file ${storageFileId}: ${message}`);
    });
}

async function uploadTemplateThumb(templateId: string, buffer: Buffer): Promise<string> {
  const storageFileId = ID.unique();

  await getServerStorage().createFile({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
    file: InputFile.fromBuffer(buffer, `templates/${templateId}.webp`),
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

export async function generateTemplateThumbStorageFileId(
  template: ProjectTemplateRow,
  ownerId: string,
): Promise<string> {
  const projectRow = toRenderableProjectRow(template, ownerId);
  const pngBuffer = await renderProjectThumbPng(projectRow);
  const thumb = await generateThumbFromBuffer(pngBuffer, { maxEdgePx: PROJECT_THUMB_WEBP_MAX_EDGE_PX });

  return uploadTemplateThumb(template.id, thumb.buffer);
}

export async function replaceTemplateThumb(template: ProjectTemplateRow, ownerId: string): Promise<string> {
  const nextThumbStorageFileId = await generateTemplateThumbStorageFileId(template, ownerId);
  const previousThumbStorageFileId = template.thumbStorageFileId;

  if (previousThumbStorageFileId && previousThumbStorageFileId !== nextThumbStorageFileId) {
    await deleteStorageFile(previousThumbStorageFileId);
  }

  return nextThumbStorageFileId;
}

export async function getTemplateThumbStream(
  template: ProjectTemplateRow,
): Promise<{ etag: string; mimeType: string; stream: Readable }> {
  if (!template.thumbStorageFileId) {
    throw new NotFoundError(API_ERROR.PROJECT_TEMPLATE_NOT_FOUND);
  }

  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getAppwriteStorageBucket(),
    fileId: template.thumbStorageFileId,
  });

  const buffer = Buffer.from(arrayBuffer);

  return {
    stream: Readable.from(buffer),
    mimeType: "image/webp",
    etag: `W/"template-thumb-${template.id}-${template.updatedAt.getTime()}"`,
  };
}

export async function deleteTemplateThumbStorageFile(storageFileId: null | string): Promise<void> {
  if (!storageFileId) {
    return;
  }

  await deleteStorageFile(storageFileId);
}
