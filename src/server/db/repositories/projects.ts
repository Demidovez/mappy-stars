import { ID, Query } from "node-appwrite";

import { getServerStorage, getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId, getAppwriteStorageBucket } from "@/server/appwrite/config";
import { isAppwriteNotFound } from "@/server/db/appwrite-error";
import { listAllRows } from "@/server/db/pagination";
import * as exportJobsRepo from "@/server/db/repositories/export-jobs";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";
import { parseProjectConfig, serializeProjectConfig } from "@/server/modules/editor/project-config";

import {
  isProjectLastSavedAtColumnSupported,
  isProjectThumbColumnSupported,
  markProjectLastSavedAtColumnUnsupported,
  markProjectThumbColumnUnsupported,
} from "./projects-thumb-column";

import type { ProjectConfig } from "@/entities/project/types";
import type { ProjectRow } from "@/server/db/types";

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseNullableVarchar(value: unknown): null | string {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return String(value);
}

function parseProject(row: AppwriteRow): ProjectRow {
  const base = mapRow<ProjectRow>(row);

  return {
    ...base,
    config: parseProjectConfig(row.config),
    ownerId: (row.ownerId as null | string | undefined) ?? null,
    guestTokenHash: (row.guestTokenHash as null | string | undefined) ?? null,
    guestTokenExpiresAt: rowParsers.parseNullableDate(row.guestTokenExpiresAt),
    thumbStorageFileId: parseNullableVarchar(row.thumbStorageFileId),
    thumbContentSignature: parseNullableVarchar(row.thumbContentSignature),
    lastSavedAt: rowParsers.parseNullableDate(row.lastSavedAt),
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

function projectRowData(data: Omit<ProjectRow, "createdAt" | "id" | "updatedAt"> & { config: ProjectConfig }) {
  const includeThumbColumns = isProjectThumbColumnSupported();
  const includeLastSavedAt = isProjectLastSavedAtColumnSupported();

  return toRowData({
    name: data.name,
    ownerId: data.ownerId,
    guestTokenHash: data.guestTokenHash,
    guestTokenExpiresAt: data.guestTokenExpiresAt,
    config: serializeProjectConfig(data.config),
    ...(includeThumbColumns
      ? {
          thumbStorageFileId: data.thumbStorageFileId ?? null,
          thumbContentSignature: data.thumbContentSignature ?? null,
        }
      : {}),
    ...(includeLastSavedAt ? { lastSavedAt: data.lastSavedAt ?? null } : {}),
  });
}

export async function findById(projectId: string): Promise<null | ProjectRow> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.projects,
      rowId: projectId,
    });

    return parseProject(row);
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}

export async function findByIdAndOwner(projectId: string, ownerId: string): Promise<null | ProjectRow> {
  const project = await findById(projectId);

  if (project?.ownerId !== ownerId) {
    return null;
  }

  return project;
}

export async function findGuestProject(projectId: string): Promise<null | ProjectRow> {
  const project = await findById(projectId);

  if (project?.ownerId !== null) {
    return null;
  }

  return project;
}

/**
 * Unclaimed guest projects (ownerId null) whose token has expired. Filters expiry in
 * code because `guestTokenExpiresAt` isn't indexed; bounded by `limit` per sweep so the
 * purge job drains the backlog in batches.
 */
export async function findExpiredGuestProjects(now: Date, limit = 100): Promise<ProjectRow[]> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projects,
    queries: [Query.isNull("ownerId"), Query.orderAsc("$createdAt"), Query.limit(limit)],
  });

  return (result.rows as AppwriteRow[])
    .map(parseProject)
    .filter((project) => project.guestTokenExpiresAt !== null && project.guestTokenExpiresAt.getTime() < now.getTime());
}

export async function listByOwner(ownerId: string): Promise<ProjectRow[]> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.projects,
    queries: [Query.equal("ownerId", ownerId), Query.orderDesc("$updatedAt")],
  });

  return rows.map(parseProject);
}

export async function countByOwner(ownerId: string): Promise<number> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projects,
    queries: [Query.equal("ownerId", ownerId), Query.limit(1)],
  });

  return result.total;
}

export async function insert(data: Omit<ProjectRow, "createdAt" | "id" | "updatedAt">): Promise<ProjectRow> {
  const now = new Date().toISOString();

  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.projects,
    rowId: ID.unique(),
    data: toRowData({
      ...projectRowData(data),
      createdAt: now,
      updatedAt: now,
    }),
  });

  return parseProject(row);
}

export async function update(
  projectId: string,
  patch: Partial<Omit<ProjectRow, "createdAt" | "id">>,
): Promise<ProjectRow> {
  const data: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (patch.name !== undefined) {
    data.name = patch.name;
  }

  if (patch.ownerId !== undefined) {
    data.ownerId = patch.ownerId;
  }

  if (patch.guestTokenHash !== undefined) {
    data.guestTokenHash = patch.guestTokenHash;
  }

  if (patch.guestTokenExpiresAt !== undefined) {
    data.guestTokenExpiresAt = patch.guestTokenExpiresAt;
  }

  if (patch.config !== undefined) {
    data.config = serializeProjectConfig(patch.config);
  }

  if (patch.thumbStorageFileId !== undefined) {
    data.thumbStorageFileId = patch.thumbStorageFileId;
  }

  if (patch.thumbContentSignature !== undefined) {
    data.thumbContentSignature = patch.thumbContentSignature;
  }

  if (patch.lastSavedAt !== undefined && isProjectLastSavedAtColumnSupported()) {
    data.lastSavedAt = patch.lastSavedAt;
  }

  try {
    const row = await getServerTablesDb().updateRow({
      databaseId: databaseId(),
      tableId: TableId.projects,
      rowId: projectId,
      data: toRowData(data),
    });

    return parseProject(row);
  } catch (error) {
    if (patch.lastSavedAt !== undefined && markProjectLastSavedAtColumnUnsupported(error)) {
      delete data.lastSavedAt;

      const row = await getServerTablesDb().updateRow({
        databaseId: databaseId(),
        tableId: TableId.projects,
        rowId: projectId,
        data: toRowData(data),
      });

      return parseProject(row);
    }

    throw error;
  }
}

export async function updateThumb(
  projectId: string,
  input: { thumbContentSignature: string; thumbStorageFileId: string },
): Promise<ProjectRow> {
  if (!isProjectThumbColumnSupported()) {
    throw new Error("project thumb columns are not available");
  }

  try {
    const row = await getServerTablesDb().updateRow({
      databaseId: databaseId(),
      tableId: TableId.projects,
      rowId: projectId,
      data: toRowData({
        thumbStorageFileId: input.thumbStorageFileId,
        thumbContentSignature: input.thumbContentSignature,
        updatedAt: new Date(),
      }),
    });

    return parseProject(row);
  } catch (error) {
    if (markProjectThumbColumnUnsupported(error)) {
      throw new Error("project thumb columns are not available");
    }

    throw error;
  }
}

export async function clearImageReferencesForOwner(userId: string, imageId: string): Promise<void> {
  const projects = await listByOwner(userId);

  await Promise.all(
    projects.map(async (project) => {
      let changed = false;

      const nextConfig = structuredClone(project.config);

      if (nextConfig.background.imageId === imageId) {
        nextConfig.background.imageId = null;
        changed = true;
      }

      for (const element of nextConfig.elements) {
        if (element.type !== "image") {
          continue;
        }

        const cfg = element.config as { userImageId?: string };

        if (cfg.userImageId === imageId) {
          cfg.userImageId = "";
          changed = true;
        }
      }

      if (!changed) {
        return;
      }

      await update(project.id, { config: nextConfig });
    }),
  );
}

export async function remove(projectId: string): Promise<void> {
  const project = await findById(projectId);

  if (project?.thumbStorageFileId) {
    await getServerStorage()
      .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: project.thumbStorageFileId })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);

        console.warn(`[projects] Failed to delete thumb storage file ${project.thumbStorageFileId}: ${message}`);
      });
  }

  const exportJobs = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    queries: [Query.equal("projectId", projectId)],
  });

  await Promise.all(
    exportJobs.map(async (job) => {
      const storageFileId = job.storageFileId as null | string | undefined;

      if (storageFileId) {
        await exportJobsRepo.deleteStorageFile(storageFileId);
      }

      await getServerTablesDb()
        .deleteRow({
          databaseId: databaseId(),
          tableId: TableId.exportJobs,
          rowId: job.$id,
        })
        .catch(() => undefined);
    }),
  );

  await getServerTablesDb().deleteRow({
    databaseId: databaseId(),
    tableId: TableId.projects,
    rowId: projectId,
  });
}
