import { Readable } from "node:stream";

import { Resvg } from "@resvg/resvg-js";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";
import { getEnvNumber } from "@/server/config/env";
import * as projectsRepo from "@/server/db/repositories/projects";
import { AppError, NotFoundError } from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import { createSemaphore } from "@/server/lib/semaphore";
import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
import { renderProjectSvg } from "@/server/modules/export/project-renderer";
import {
  generateThumbFromBuffer,
  PROJECT_THUMB_RASTER_MAX_EDGE_PX,
  PROJECT_THUMB_WEBP_MAX_EDGE_PX,
} from "@/server/modules/user-images/thumb-generator";
import { API_ERROR } from "@/shared/lib/error-codes";

import { scheduleProjectThumbRefresh } from "./project-thumb-scheduler";

import type { ProjectRow } from "@/server/db/types";

const PROJECT_THUMB_RENDER_CONCURRENCY = Math.max(1, Math.floor(getEnvNumber("PROJECT_THUMB_MAX_CONCURRENCY", 2)));
const thumbRenderSemaphore = createSemaphore(PROJECT_THUMB_RENDER_CONCURRENCY);

type ResvgFitTo = { mode: "height"; value: number } | { mode: "width"; value: number };

function resolveProjectRasterFitTo(width: number, height: number, maxEdgePx: number): ResvgFitTo {
  if (width >= height) {
    return { mode: "width", value: maxEdgePx };
  }

  return { mode: "height", value: maxEdgePx };
}

async function deleteStorageFile(storageFileId: string): Promise<void> {
  await getServerStorage()
    .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[project-thumb] Failed to delete storage file ${storageFileId}: ${message}`);
    });
}

async function uploadThumbToStorage(userId: string, projectId: string, buffer: Buffer): Promise<string> {
  const storageFileId = ID.unique();

  await getServerStorage().createFile({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
    file: InputFile.fromBuffer(buffer, `${userId}/project-thumbs/${projectId}.webp`),
  });

  return storageFileId;
}

async function downloadBuffer(storageFileId: string): Promise<Buffer> {
  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
  });

  return Buffer.from(arrayBuffer);
}

export async function renderProjectRasterPng(project: ProjectRow, maxEdgePx: number): Promise<Buffer> {
  const svg = await renderProjectSvg(project);
  const { width, height } = project.config;
  const fitTo = resolveProjectRasterFitTo(width, height, maxEdgePx);

  return Buffer.from(new Resvg(svg, { fitTo }).render().asPng());
}

export async function renderProjectThumbPng(project: ProjectRow): Promise<Buffer> {
  return renderProjectRasterPng(project, PROJECT_THUMB_RASTER_MAX_EDGE_PX);
}

async function generateAndStoreThumb(project: ProjectRow, contentSignature: string): Promise<ProjectRow> {
  const ownerId = project.ownerId;

  if (!ownerId) {
    return project;
  }

  const pngBuffer = await renderProjectThumbPng(project);
  const thumb = await generateThumbFromBuffer(pngBuffer, { maxEdgePx: PROJECT_THUMB_WEBP_MAX_EDGE_PX });
  const thumbStorageFileId = await uploadThumbToStorage(ownerId, project.id, thumb.buffer);
  const previousThumbStorageFileId = project.thumbStorageFileId;

  try {
    return await projectsRepo.updateThumb(project.id, {
      thumbStorageFileId,
      thumbContentSignature: contentSignature,
    });
  } catch (error) {
    await deleteStorageFile(thumbStorageFileId);

    throw error;
  } finally {
    if (previousThumbStorageFileId && previousThumbStorageFileId !== thumbStorageFileId) {
      await deleteStorageFile(previousThumbStorageFileId);
    }
  }
}

export async function runProjectThumbRefresh(projectId: string, requestedSignature: string): Promise<void> {
  return refreshProjectThumb(projectId, requestedSignature);
}

async function refreshProjectThumb(projectId: string, requestedSignature: string): Promise<void> {
  await thumbRenderSemaphore.run(async () => {
    await withKeyedLock(`project-thumb:${projectId}`, async () => {
      const project = await projectsRepo.findById(projectId);

      if (!project?.ownerId) {
        return;
      }

      const currentSignature = computeProjectContentSignature(project);

      if (currentSignature !== requestedSignature) {
        return;
      }

      if (project.thumbContentSignature === currentSignature && project.thumbStorageFileId) {
        return;
      }

      await generateAndStoreThumb(project, currentSignature);
    });
  });
}

/**
 * Streams a stored project thumb for the owner. Never renders inline: missing or
 * stale thumbs schedule a background refresh (bounded by PROJECT_THUMB_MAX_CONCURRENCY)
 * so listing many projects cannot pile sync Celestial/Resvg work onto GET handlers.
 *
 * When a stored file exists but the signature is stale, the stale WebP is still
 * returned so cards stay filled while the fresh render runs.
 */
export async function getThumbStreamForOwner(
  userId: string,
  projectId: string,
): Promise<{ etag: string; mimeType: string; stream: Readable }> {
  const project = await projectsRepo.findByIdAndOwner(projectId, userId);

  if (!project) {
    throw new NotFoundError(API_ERROR.PROJECT_NOT_FOUND);
  }

  const contentSignature = computeProjectContentSignature(project);
  const hasFreshThumb = Boolean(project.thumbStorageFileId) && project.thumbContentSignature === contentSignature;

  if (!hasFreshThumb) {
    scheduleProjectThumbRefresh(project.id, contentSignature);
  }

  if (!project.thumbStorageFileId) {
    throw new AppError(404, API_ERROR.PROJECT_THUMB_NOT_READY, "Not Found");
  }

  const etagSignature = project.thumbContentSignature ?? contentSignature;
  const buffer = await downloadBuffer(project.thumbStorageFileId);

  return {
    stream: Readable.from(buffer),
    mimeType: "image/webp",
    etag: `W/"thumb-${etagSignature}"`,
  };
}
