import { ID, Query } from "node-appwrite";

import { getServerStorage, getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId, getAppwriteStorageBucket } from "@/server/appwrite/config";
import { isAppwriteNotFound } from "@/server/db/appwrite-error";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";
import { parseProjectConfig, serializeProjectConfig } from "@/server/modules/editor/project-config";

import type { ProjectConfig } from "@/entities/project/types";
import type { ProjectTemplateRow } from "@/server/db/types";

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseNullableVarchar(value: unknown): null | string {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return String(value);
}

function parseTemplate(row: AppwriteRow): ProjectTemplateRow {
  const base = mapRow<ProjectTemplateRow>(row);

  return {
    ...base,
    config: parseProjectConfig(row.config),
    description: String(row.description ?? ""),
    disabled: Boolean(row.disabled),
    sortOrder: Number(row.sortOrder ?? 0),
    sourceProjectId: String(row.sourceProjectId),
    previewStorageFileId: parseNullableVarchar(row.previewStorageFileId),
    thumbStorageFileId: parseNullableVarchar(row.thumbStorageFileId),
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

function templateRowData(data: Omit<ProjectTemplateRow, "createdAt" | "id" | "updatedAt"> & { config: ProjectConfig }) {
  return toRowData({
    sourceProjectId: data.sourceProjectId,
    name: data.name,
    description: data.description,
    config: serializeProjectConfig(data.config),
    disabled: data.disabled,
    previewStorageFileId: data.previewStorageFileId ?? null,
    thumbStorageFileId: data.thumbStorageFileId ?? null,
    sortOrder: data.sortOrder,
  });
}

async function deleteTemplateStorageFile(storageFileId: string): Promise<void> {
  await getServerStorage()
    .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);

      console.warn(`[project-templates] Failed to delete template storage file ${storageFileId}: ${message}`);
    });
}

export async function findById(templateId: string): Promise<null | ProjectTemplateRow> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.projectTemplates,
      rowId: templateId,
    });

    return parseTemplate(row);
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}

export async function findBySourceProjectId(sourceProjectId: string): Promise<null | ProjectTemplateRow> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projectTemplates,
    queries: [Query.equal("sourceProjectId", sourceProjectId), Query.limit(1)],
  });

  const row = result.rows[0];

  return row ? parseTemplate(row) : null;
}

export async function listEnabled(): Promise<ProjectTemplateRow[]> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projectTemplates,
    queries: [Query.equal("disabled", false), Query.orderAsc("sortOrder"), Query.limit(100)],
  });

  return result.rows.map(parseTemplate);
}

export async function listAll(): Promise<ProjectTemplateRow[]> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projectTemplates,
    queries: [Query.orderAsc("sortOrder"), Query.limit(100)],
  });

  return result.rows.map(parseTemplate);
}

export async function insert(
  data: Omit<ProjectTemplateRow, "createdAt" | "id" | "updatedAt"> & { config: ProjectConfig },
): Promise<ProjectTemplateRow> {
  const now = new Date().toISOString();

  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.projectTemplates,
    rowId: ID.unique(),
    data: toRowData({
      ...templateRowData(data),
      createdAt: now,
      updatedAt: now,
    }),
  });

  return parseTemplate(row);
}

export async function update(
  templateId: string,
  data: Partial<Omit<ProjectTemplateRow, "createdAt" | "id" | "updatedAt">> & { config?: ProjectConfig },
): Promise<ProjectTemplateRow> {
  const payload: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (data.sourceProjectId !== undefined) {
    payload.sourceProjectId = data.sourceProjectId;
  }

  if (data.name !== undefined) {
    payload.name = data.name;
  }

  if (data.description !== undefined) {
    payload.description = data.description;
  }

  if (data.config !== undefined) {
    payload.config = serializeProjectConfig(data.config);
  }

  if (data.disabled !== undefined) {
    payload.disabled = data.disabled;
  }

  if (data.previewStorageFileId !== undefined) {
    payload.previewStorageFileId = data.previewStorageFileId ?? null;
  }

  if (data.thumbStorageFileId !== undefined) {
    payload.thumbStorageFileId = data.thumbStorageFileId ?? null;
  }

  if (data.sortOrder !== undefined) {
    payload.sortOrder = data.sortOrder;
  }

  const row = await getServerTablesDb().updateRow({
    databaseId: databaseId(),
    tableId: TableId.projectTemplates,
    rowId: templateId,
    data: toRowData(payload),
  });

  return parseTemplate(row);
}

export async function remove(templateId: string): Promise<void> {
  const template = await findById(templateId);

  if (!template) {
    return;
  }

  if (template.previewStorageFileId) {
    await deleteTemplateStorageFile(template.previewStorageFileId);
  }

  if (template.thumbStorageFileId) {
    await deleteTemplateStorageFile(template.thumbStorageFileId);
  }

  await getServerTablesDb().deleteRow({
    databaseId: databaseId(),
    tableId: TableId.projectTemplates,
    rowId: templateId,
  });
}

export async function deleteBySourceProjectId(sourceProjectId: string): Promise<void> {
  const template = await findBySourceProjectId(sourceProjectId);

  if (!template) {
    return;
  }

  await remove(template.id);
}
