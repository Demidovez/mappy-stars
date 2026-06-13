import { ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { ExportJobRow } from "@/server/db/types";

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
    payloadBase64: (row.payloadBase64 as null | string | undefined) ?? null,
    errorMessage: (row.errorMessage as null | string | undefined) ?? null,
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

export async function countRecentForUser(userId: string, since: Date): Promise<number> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.exportJobs,
    queries: [Query.equal("userId", userId), Query.greaterThan("$createdAt", since.toISOString()), Query.limit(100)],
  });

  return result.total;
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
  } catch {
    return null;
  }
}

export async function insert(input: {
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
      payloadBase64: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    }),
  });

  return parseExportJob(row);
}

export async function update(
  jobId: string,
  patch: Partial<Pick<ExportJobRow, "errorMessage" | "fileName" | "mimeType" | "payloadBase64" | "status">>,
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
