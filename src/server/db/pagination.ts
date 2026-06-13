import { Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";

import type { AppwriteRow } from "@/server/db/rows";

const PAGE_SIZE = 100;

export async function listAllRows(params: {
  databaseId: string;
  tableId: string;
  queries?: string[];
}): Promise<AppwriteRow[]> {
  const tablesDb = getServerTablesDb();
  const { databaseId, queries = [], tableId } = params;
  const rows: AppwriteRow[] = [];

  let offset = 0;

  for (;;) {
    const result = await tablesDb.listRows({
      databaseId,
      tableId,
      queries: [...queries, Query.limit(PAGE_SIZE), Query.offset(offset)],
    });

    const page = result.rows as AppwriteRow[];

    if (page.length === 0) {
      break;
    }

    rows.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }

    offset += PAGE_SIZE;
  }

  return rows;
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}
