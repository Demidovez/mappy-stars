import { ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { listAllRows } from "@/server/db/pagination";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { UserImageRow } from "@/server/db/types";

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseUserImage(row: AppwriteRow): UserImageRow {
  const base = mapRow<UserImageRow>(row);

  return {
    ...base,
    userId: String(row.userId ?? ""),
    displayName: String(row.displayName ?? ""),
    storageFileId: String(row.storageFileId ?? ""),
    mimeType: String(row.mimeType ?? ""),
    sizeBytes: Number(row.sizeBytes ?? 0),
    widthPx: row.widthPx === null || row.widthPx === undefined ? null : Number(row.widthPx),
    heightPx: row.heightPx === null || row.heightPx === undefined ? null : Number(row.heightPx),
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

export async function listForUser(userId: string): Promise<UserImageRow[]> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.userImages,
    queries: [Query.equal("userId", userId), Query.orderDesc("$createdAt")],
  });

  return rows.map(parseUserImage);
}

export async function findByIdForUser(userId: string, imageId: string): Promise<null | UserImageRow> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.userImages,
      rowId: imageId,
    });

    const image = parseUserImage(row);

    return image.userId === userId ? image : null;
  } catch {
    return null;
  }
}

export async function insert(input: {
  displayName: string;
  mimeType: string;
  sizeBytes: number;
  storageFileId: string;
  userId: string;
  heightPx?: null | number;
  widthPx?: null | number;
}): Promise<UserImageRow> {
  const now = new Date().toISOString();

  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.userImages,
    rowId: ID.unique(),
    data: toRowData({
      ...input,
      widthPx: input.widthPx ?? null,
      heightPx: input.heightPx ?? null,
      createdAt: now,
      updatedAt: now,
    }),
  });

  return parseUserImage(row);
}

export async function updateDisplayName(imageId: string, displayName: string): Promise<UserImageRow> {
  const row = await getServerTablesDb().updateRow({
    databaseId: databaseId(),
    tableId: TableId.userImages,
    rowId: imageId,
    data: toRowData({
      displayName,
      updatedAt: new Date(),
    }),
  });

  return parseUserImage(row);
}

export async function remove(imageId: string): Promise<null | UserImageRow> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.userImages,
      rowId: imageId,
    });

    const image = parseUserImage(row);

    await getServerTablesDb().deleteRow({
      databaseId: databaseId(),
      tableId: TableId.userImages,
      rowId: imageId,
    });

    return image;
  } catch {
    return null;
  }
}
