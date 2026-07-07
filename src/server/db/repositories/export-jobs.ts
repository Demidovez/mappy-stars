import { ID, Query } from "node-appwrite";

import { getServerStorage, getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId, getAppwriteStorageBucket } from "@/server/appwrite/config";
import { isAppwriteNotFound } from "@/server/db/appwrite-error";
import { listAllRows } from "@/server/db/pagination";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";
import { type ExportFormat } from "@/shared/lib/export-credit-pricing";

import type { ExportJobRow } from "@/server/db/types";

const REUSABLE_EXPORT_FORMATS: ExportFormat[] = ["png", "pdf"];
/** Appwrite system attribute holding the row creation timestamp. */
const CREATED_AT_FIELD = "$createdAt";

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseExportJob(row: AppwriteRow): ExportJobRow {
  const base = mapRow<ExportJobRow>(row);

  return {
    ...base,
    projectId: String(row.projectId ?? ""),
    userId: String(row.userId ?? ""),
    format: String(row.format ?? ""),
    status: String(row.status ?? "processing"),
    fileName: (row.fileName as null | string | undefined) ?? null,
    mimeType: (row.mimeType as null | string | undefined) ?? null,
    storageFileId: (row.storageFileId as null | string | undefined) ?? null,
    contentSignature: (row.contentSignature as null | string | undefined) ?? null,
    errorMessage: (row.errorMessage as null | string | undefined) ?? null,
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

export async function countRecentForUser(userId: string, since: Date): Promise<number> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    queries: [Query.equal("userId", userId), Query.greaterThan(CREATED_AT_FIELD, since.toISOString())],
  });

  return rows.filter((row) => row.status !== "failed").length;
}

/**
 * Newest completed export for (projectId, format) whose artifact still reflects the
 * current project state, so it can be re-served (or free-re-rendered) instead of
 * charging again. Prefers a row that still has a stored file.
 *
 * A job is reusable when its `contentSignature` matches the project's current
 * signature — a pure function of the render-relevant config, so a non-visual save
 * (which bumps `updatedAt` but leaves `config` unchanged) keeps the export free.
 * Legacy jobs predating the signature field (null) fall back to the old temporal
 * rule: created at/after the project's last modification.
 */
async function listCompletedJobsForProject(projectId: string): Promise<ExportJobRow[]> {
  // Only `projectId` and the system `$createdAt` are indexed, so filter on projectId
  // and narrow by status/format/signature in code (matches the indexed-only query
  // pattern elsewhere). No `$createdAt` lower bound: a signature match is reusable
  // regardless of age (e.g. the user reverted to an already-exported state).
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    queries: [Query.equal("projectId", projectId), Query.orderDesc(CREATED_AT_FIELD), Query.limit(50)],
  });

  return (result.rows as AppwriteRow[]).map(parseExportJob).filter((job) => job.status === "completed");
}

function isJobReusableForState(job: ExportJobRow, contentSignature: string, notModifiedSinceMs: number): boolean {
  return job.contentSignature !== null
    ? job.contentSignature === contentSignature
    : job.createdAt.getTime() >= notModifiedSinceMs;
}

export async function findReusableCompleted(
  projectId: string,
  format: string,
  contentSignature: string,
  notModifiedSince: Date,
): Promise<ExportJobRow | null> {
  const notModifiedSinceMs = notModifiedSince.getTime();

  const jobs = (await listCompletedJobsForProject(projectId))
    .filter((job) => job.format === format)
    .filter((job) => isJobReusableForState(job, contentSignature, notModifiedSinceMs));

  return jobs.find((job) => job.storageFileId) ?? jobs[0] ?? null;
}

/** Formats with at least one completed export matching the project's current content signature. */
export async function listReusableCompletedFormats(
  projectId: string,
  contentSignature: string,
  notModifiedSince: Date,
): Promise<ExportFormat[]> {
  const notModifiedSinceMs = notModifiedSince.getTime();

  const jobs = (await listCompletedJobsForProject(projectId)).filter((job) =>
    isJobReusableForState(job, contentSignature, notModifiedSinceMs),
  );

  return REUSABLE_EXPORT_FORMATS.filter((format) => jobs.some((job) => job.format === format));
}

/**
 * Jobs left in `processing` past a cutoff — orphaned when the process died mid-render
 * (deploy, OOM, timeout). The `status` filter uses the idx_status index; the
 * `$createdAt` bound keeps genuinely in-flight renders out of the result.
 */
export async function findStuckProcessing(olderThan: Date, limit = 100): Promise<ExportJobRow[]> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    queries: [
      Query.equal("status", "processing"),
      Query.lessThan(CREATED_AT_FIELD, olderThan.toISOString()),
      Query.orderAsc(CREATED_AT_FIELD),
      Query.limit(limit),
    ],
  });

  return (result.rows as AppwriteRow[]).map(parseExportJob);
}

export async function findByIdForUser(jobId: string, userId: string): Promise<ExportJobRow | null> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.exportJobs,
      rowId: jobId,
    });

    const job = parseExportJob(row);

    return job.userId === userId ? job : null;
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}

export async function insert(input: {
  contentSignature: string;
  format: string;
  projectId: string;
  userId: string;
  status?: string;
}): Promise<ExportJobRow> {
  const now = new Date().toISOString();

  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    rowId: ID.unique(),
    data: toRowData({
      ...input,
      status: input.status ?? "processing",
      fileName: null,
      mimeType: null,
      storageFileId: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    }),
  });

  return parseExportJob(row);
}

export async function update(
  jobId: string,
  patch: Partial<Pick<ExportJobRow, "errorMessage" | "fileName" | "mimeType" | "status" | "storageFileId">>,
): Promise<ExportJobRow> {
  const row = await getServerTablesDb().updateRow({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    rowId: jobId,
    data: toRowData({
      ...patch,
      updatedAt: new Date(),
    }),
  });

  return parseExportJob(row);
}

export async function deleteStorageFile(storageFileId: string): Promise<void> {
  await getServerStorage()
    .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId })
    .catch(() => undefined);
}
