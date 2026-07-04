import { Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";

import type { AppwriteRow } from "@/server/db/rows";

const PAGE_SIZE = 100;
/**
 * Safety ceiling for a full-table read. Well above any legitimate per-user list (Plus image
 * cap is 1000), so it never truncates real data — it only backstops a pathological/bugged
 * loop. If ever hit, we log loudly rather than silently drop rows.
 */
const MAX_ROWS = 10_000;

/**
 * Reads all rows for a query using keyset (cursor) pagination. Appwrite's `offset` scans and
 * skips rows, so it degrades linearly with depth; `cursorAfter` anchors on the last row's id
 * and stays O(page) per request (M8). Bounded by {@link MAX_ROWS}.
 */
export async function listAllRows(params: {
  databaseId: string;
  tableId: string;
  queries?: string[];
}): Promise<AppwriteRow[]> {
  const tablesDb = getServerTablesDb();
  const { databaseId, queries = [], tableId } = params;
  const rows: AppwriteRow[] = [];

  let cursor: null | string = null;

  for (;;) {
    const pageQueries = [...queries, Query.limit(PAGE_SIZE)];

    if (cursor) {
      pageQueries.push(Query.cursorAfter(cursor));
    }

    const result = await tablesDb.listRows({ databaseId, tableId, queries: pageQueries });
    const page = result.rows as AppwriteRow[];

    if (page.length === 0) {
      break;
    }

    rows.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }

    if (rows.length >= MAX_ROWS) {
      console.warn(`[pagination] listAllRows hit the ${MAX_ROWS}-row cap for table ${tableId}; results truncated.`);
      break;
    }

    const lastRow = page[page.length - 1];

    if (!lastRow) {
      break;
    }

    cursor = lastRow.$id;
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
