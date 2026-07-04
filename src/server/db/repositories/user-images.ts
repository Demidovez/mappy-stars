import { ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { isAppwriteNotFound } from "@/server/db/appwrite-error";
import { listAllRows } from "@/server/db/pagination";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import {
  isThumbStorageFileIdColumnSupported,
  markThumbStorageFileIdColumnUnsupported,
} from "./user-images-thumb-column";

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
    thumbStorageFileId:
      row.thumbStorageFileId === null || row.thumbStorageFileId === undefined || row.thumbStorageFileId === ""
        ? null
        : String(row.thumbStorageFileId),
    mimeType: String(row.mimeType ?? ""),
    sizeBytes: Number(row.sizeBytes ?? 0),
    widthPx: row.widthPx === null || row.widthPx === undefined ? null : Number(row.widthPx),
    heightPx: row.heightPx === null || row.heightPx === undefined ? null : Number(row.heightPx),
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

export async function countForUser(userId: string): Promise<number> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.userImages,
    queries: [Query.equal("userId", userId), Query.limit(1)],
  });

  return result.total;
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
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}

export async function insert(input: {
  displayName: string;
  mimeType: string;
  sizeBytes: number;
  storageFileId: string;
  userId: string;
  heightPx?: null | number;
  thumbStorageFileId?: null | string;
  widthPx?: null | number;
}): Promise<UserImageRow> {
  const now = new Date().toISOString();
  const includeThumbColumn = isThumbStorageFileIdColumnSupported();

  const createRow = async (withThumbColumn: boolean) =>
    getServerTablesDb().createRow({
      databaseId: databaseId(),
      tableId: TableId.userImages,
      rowId: ID.unique(),
      data: toRowData({
        userId: input.userId,
        displayName: input.displayName,
        storageFileId: input.storageFileId,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        ...(withThumbColumn ? { thumbStorageFileId: input.thumbStorageFileId ?? null } : {}),
        widthPx: input.widthPx ?? null,
        heightPx: input.heightPx ?? null,
        createdAt: now,
        updatedAt: now,
      }),
    });

  try {
    const row = await createRow(includeThumbColumn);

    return parseUserImage(row);
  } catch (error) {
    if (!includeThumbColumn || !markThumbStorageFileIdColumnUnsupported(error)) {
      throw error;
    }

    const row = await createRow(false);

    return parseUserImage(row);
  }
}

export async function updateThumbStorageFileId(imageId: string, thumbStorageFileId: string): Promise<UserImageRow> {
  if (!isThumbStorageFileIdColumnSupported()) {
    throw new Error("thumbStorageFileId column is not available");
  }

  try {
    const row = await getServerTablesDb().updateRow({
      databaseId: databaseId(),
      tableId: TableId.userImages,
      rowId: imageId,
      data: toRowData({
        thumbStorageFileId,
        updatedAt: new Date(),
      }),
    });

    return parseUserImage(row);
  } catch (error) {
    if (markThumbStorageFileIdColumnUnsupported(error)) {
      throw new Error("thumbStorageFileId column is not available");
    }

    throw error;
  }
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
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}
