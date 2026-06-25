import { ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { chunkArray, listAllRows } from "@/server/db/pagination";
import * as exportJobsRepo from "@/server/db/repositories/export-jobs";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { ProjectElementRow, ProjectRow, ProjectWithElements } from "@/server/db/types";
import type { ProjectElementType } from "@/server/modules/common/enums";

const CREATE_ROWS_BATCH_SIZE = 100;

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseProject(row: AppwriteRow): ProjectRow {
  const base = mapRow<ProjectRow>(row);

  return {
    ...base,
    description: (row.description as null | string | undefined) ?? null,
    posterWidth: Number(row.posterWidth ?? 3508),
    posterHeight: Number(row.posterHeight ?? 4961),
    backgroundColor: String(row.backgroundColor ?? "#0f172a"),
    posterBackgroundUserImageId: (row.posterBackgroundUserImageId as null | string | undefined) ?? null,
    posterBackgroundObjectFit: String(row.posterBackgroundObjectFit ?? "cover"),
    posterBackgroundObjectPosition: String(row.posterBackgroundObjectPosition ?? "center"),
    posterBackgroundImageVisible: row.posterBackgroundImageVisible !== false,
    ownerId: (row.ownerId as null | string | undefined) ?? null,
    guestTokenHash: (row.guestTokenHash as null | string | undefined) ?? null,
    guestTokenExpiresAt: rowParsers.parseNullableDate(row.guestTokenExpiresAt),
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

function parseProjectElement(row: AppwriteRow): ProjectElementRow {
  const base = mapRow<ProjectElementRow>(row);

  return {
    ...base,
    projectId: String(row.projectId ?? ""),
    type: String(row.type) as ProjectElementType,
    name: String(row.name ?? ""),
    layerOrder: Number(row.layerOrder ?? 0),
    x: Number(row.x ?? 0),
    y: Number(row.y ?? 0),
    width: Number(row.width ?? 0),
    height: Number(row.height ?? 0),
    rotation: Number(row.rotation ?? 0),
    locked: Boolean(row.locked),
    visible: row.visible !== false,
    config: rowParsers.parseJsonObject(row.config),
  };
}

function elementRowData(projectId: string, element: ProjectElementRow): Record<string, unknown> {
  return toRowData({
    projectId,
    type: element.type,
    name: element.name,
    layerOrder: element.layerOrder,
    x: element.x,
    y: element.y,
    width: element.width,
    height: element.height,
    rotation: element.rotation,
    locked: element.locked,
    visible: element.visible,
    config: element.config,
  });
}

async function listElements(projectId: string): Promise<ProjectElementRow[]> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.projectElements,
    queries: [Query.equal("projectId", projectId)],
  });

  return rows.map(parseProjectElement);
}

export async function findById(projectId: string): Promise<null | ProjectWithElements> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.projects,
      rowId: projectId,
    });

    return { ...parseProject(row), elements: await listElements(projectId) };
  } catch {
    return null;
  }
}

export async function findByIdAndOwner(projectId: string, ownerId: string): Promise<null | ProjectWithElements> {
  const project = await findById(projectId);

  if (project?.ownerId !== ownerId) {
    return null;
  }

  return project;
}

export async function findGuestProject(projectId: string): Promise<null | ProjectWithElements> {
  const project = await findById(projectId);

  if (project?.ownerId !== null) {
    return null;
  }

  return project;
}

export async function listByOwner(ownerId: string): Promise<ProjectWithElements[]> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.projects,
    queries: [Query.equal("ownerId", ownerId), Query.orderDesc("$updatedAt")],
  });

  return Promise.all(
    rows.map(async (row) => ({
      ...parseProject(row),
      elements: await listElements(row.$id),
    })),
  );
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
      ...data,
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
  const row = await getServerTablesDb().updateRow({
    databaseId: databaseId(),
    tableId: TableId.projects,
    rowId: projectId,
    data: toRowData({
      ...patch,
      updatedAt: new Date(),
    }),
  });

  return parseProject(row);
}

export async function clearPosterBackgroundImageReferences(imageId: string): Promise<void> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.projects,
    queries: [Query.equal("posterBackgroundUserImageId", imageId)],
  });

  await Promise.all(
    rows.map((row) =>
      getServerTablesDb().updateRow({
        databaseId: databaseId(),
        tableId: TableId.projects,
        rowId: row.$id,
        data: toRowData({
          posterBackgroundUserImageId: null,
          updatedAt: new Date(),
        }),
      }),
    ),
  );
}

async function deleteElementsByIds(elementIds: string[]): Promise<void> {
  await Promise.all(
    elementIds.map((rowId) =>
      getServerTablesDb()
        .deleteRow({
          databaseId: databaseId(),
          tableId: TableId.projectElements,
          rowId,
        })
        .catch(() => undefined),
    ),
  );
}

export async function remove(projectId: string): Promise<void> {
  const elements = await listElements(projectId);

  await deleteElementsByIds(elements.map((element) => element.id));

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

async function upsertElement(projectId: string, element: ProjectElementRow): Promise<void> {
  const data = elementRowData(projectId, element);

  try {
    await getServerTablesDb().updateRow({
      databaseId: databaseId(),
      tableId: TableId.projectElements,
      rowId: element.id,
      data,
    });
  } catch {
    await getServerTablesDb().createRow({
      databaseId: databaseId(),
      tableId: TableId.projectElements,
      rowId: element.id,
      data,
    });
  }
}

export async function replaceElements(projectId: string, elements: ProjectElementRow[]): Promise<void> {
  const existing = await listElements(projectId);
  const nextIds = new Set(elements.map((element) => element.id));
  const toDelete = existing.filter((element) => !nextIds.has(element.id));

  for (const element of elements) {
    await upsertElement(projectId, element);
  }

  await deleteElementsByIds(toDelete.map((element) => element.id));
}

export async function insertElements(projectId: string, elements: ProjectElementRow[]): Promise<void> {
  if (elements.length === 0) {
    return;
  }

  for (const batch of chunkArray(elements, CREATE_ROWS_BATCH_SIZE)) {
    await getServerTablesDb().createRows({
      databaseId: databaseId(),
      tableId: TableId.projectElements,
      rows: batch.map((element) => ({
        $id: element.id,
        ...elementRowData(projectId, element),
      })),
    });
  }
}
