import { ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { listAllRows } from "@/server/db/pagination";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { CreditTransactionRow } from "@/server/db/types";

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseCreditTransaction(row: AppwriteRow): CreditTransactionRow {
  const base = mapRow<CreditTransactionRow>(row);

  return {
    ...base,
    amount: Number(row.amount ?? 0),
    balanceAfter: Number(row.balanceAfter ?? 0),
    metadata: rowParsers.parseJsonObject(row.metadata),
    createdAt: rowParsers.parseDate(row.$createdAt),
  };
}

export async function insert(input: {
  amount: number;
  balanceAfter: number;
  reason: string;
  userId: string;
  metadata?: Record<string, unknown>;
}): Promise<CreditTransactionRow> {
  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.creditTransactions,
    rowId: ID.unique(),
    data: toRowData({
      userId: input.userId,
      amount: input.amount,
      reason: input.reason,
      balanceAfter: input.balanceAfter,
      metadata: input.metadata ?? {},
      createdAt: new Date(),
    }),
  });

  return parseCreditTransaction(row);
}

/**
 * Finds a credit transaction of the given reason whose metadata references `jobId`.
 * Used to make export refunds idempotent (query is indexed on userId+reason; the
 * jobId lives in the JSON metadata, so it's matched in code).
 */
export async function findByJobId(userId: string, reason: string, jobId: string): Promise<CreditTransactionRow | null> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.creditTransactions,
    queries: [Query.equal("userId", userId), Query.equal("reason", reason)],
  });

  const match = rows.map(parseCreditTransaction).find((transaction) => transaction.metadata.jobId === jobId);

  return match ?? null;
}

export async function hasTransaction(userId: string, reason: string): Promise<boolean> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.creditTransactions,
    queries: [Query.equal("userId", userId), Query.equal("reason", reason), Query.limit(1)],
  });

  return result.rows.length > 0;
}

export async function listForUser(userId: string): Promise<CreditTransactionRow[]> {
  const rows = await listAllRows({
    databaseId: databaseId(),
    tableId: TableId.creditTransactions,
    queries: [Query.equal("userId", userId), Query.orderDesc("$createdAt")],
  });

  return rows.map(parseCreditTransaction);
}
