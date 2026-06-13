import { ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { ProjectElementRow, ProjectRow, ProjectWithElements } from "@/server/db/types";
import type { ProjectElementType } from "@/server/modules/common/enums";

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

async function listElements(projectId: string): Promise<ProjectElementRow[]> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projectElements,
    queries: [Query.equal("projectId", projectId), Query.limit(500)],
  });

  return result.rows.map(parseProjectElement);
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
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.projects,
    queries: [Query.equal("ownerId", ownerId), Query.orderDesc("updatedAt"), Query.limit(500)],
  });

  return Promise.all(
    result.rows.map(async (row) => ({
      ...parseProject(row),
      elements: await listElements(row.$id),
    })),
  );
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

export async function remove(projectId: string): Promise<void> {
  const elements = await listElements(projectId);

  await Promise.all(
    elements.map((element) =>
      getServerTablesDb().deleteRow({
        databaseId: databaseId(),
        tableId: TableId.projectElements,
        rowId: element.id,
      }),
    ),
  );

  await getServerTablesDb().deleteRow({
    databaseId: databaseId(),
    tableId: TableId.projects,
    rowId: projectId,
  });
}

export async function replaceElements(projectId: string, elements: ProjectElementRow[]): Promise<void> {
  const existing = await listElements(projectId);

  await Promise.all(
    existing.map((element) =>
      getServerTablesDb().deleteRow({
        databaseId: databaseId(),
        tableId: TableId.projectElements,
        rowId: element.id,
      }),
    ),
  );

  if (elements.length === 0) {
    return;
  }

  await getServerTablesDb().createRows({
    databaseId: databaseId(),
    tableId: TableId.projectElements,
    rows: elements.map((element) => ({
      $id: element.id,
      ...toRowData({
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
      }),
    })),
  });
}
