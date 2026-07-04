import { Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { isAppwriteNotFound } from "@/server/db/appwrite-error";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { UserRow } from "@/server/db/types";
import type { SubscriptionTier } from "@/server/modules/common/enums";

function parseUser(row: AppwriteRow): UserRow {
  const base = mapRow<UserRow>(row);

  return {
    ...base,
    avatarColor: (row.avatarColor as null | string | undefined) ?? null,
    avatarUrl: (row.avatarUrl as null | string | undefined) ?? null,
    displayName: (row.displayName as null | string | undefined) ?? null,
    subscriptionTier: base.subscriptionTier,
    credits: Number(row.credits ?? 0),
    promoCodeActivatedAt: rowParsers.parseNullableDate(row.promoCodeActivatedAt),
    createdAt: rowParsers.parseDate(row.$createdAt),
    updatedAt: rowParsers.parseDate(row.$updatedAt),
  };
}

function databaseId(): string {
  return getAppwriteDatabaseId();
}

export async function findById(id: string): Promise<null | UserRow> {
  try {
    const row = await getServerTablesDb().getRow({
      databaseId: databaseId(),
      tableId: TableId.users,
      rowId: id,
    });

    return parseUser(row);
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}

export async function findByEmail(email: string): Promise<null | UserRow> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.users,
    queries: [Query.equal("email", email.toLowerCase()), Query.limit(1)],
  });

  const row = result.rows[0];

  return row ? parseUser(row) : null;
}

export async function insert(input: {
  email: string;
  id: string;
  avatarColor?: null | string;
  avatarUrl?: null | string;
  credits?: number;
  displayName?: null | string;
  subscriptionTier?: SubscriptionTier;
}): Promise<UserRow> {
  const now = new Date().toISOString();

  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.users,
    rowId: input.id,
    data: toRowData({
      avatarColor: input.avatarColor ?? null,
      avatarUrl: input.avatarUrl ?? null,
      email: input.email.toLowerCase(),
      displayName: input.displayName ?? null,
      subscriptionTier: input.subscriptionTier ?? "FREE",
      credits: input.credits ?? 0,
      promoCodeActivatedAt: null,
      createdAt: now,
      updatedAt: now,
    }),
  });

  return parseUser(row);
}

export async function update(
  id: string,
  patch: Partial<
    Pick<UserRow, "avatarColor" | "avatarUrl" | "credits" | "displayName" | "promoCodeActivatedAt" | "subscriptionTier">
  >,
): Promise<UserRow> {
  const row = await getServerTablesDb().updateRow({
    databaseId: databaseId(),
    tableId: TableId.users,
    rowId: id,
    data: toRowData({
      ...patch,
      updatedAt: new Date(),
    }),
  });

  return parseUser(row);
}

export async function incrementCredits(id: string, amount: number): Promise<number> {
  const row = await getServerTablesDb().incrementRowColumn({
    databaseId: databaseId(),
    tableId: TableId.users,
    rowId: id,
    column: "credits",
    value: amount,
  });

  return Number(row.credits ?? 0);
}

export async function decrementCreditsIfEnough(id: string, amount: number): Promise<null | number> {
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  try {
    const row = await getServerTablesDb().decrementRowColumn({
      databaseId: databaseId(),
      tableId: TableId.users,
      rowId: id,
      column: "credits",
      value: amount,
    });

    const credits = Number(row.credits ?? 0);

    if (credits < 0) {
      await incrementCredits(id, amount);

      return null;
    }

    return credits;
  } catch (error) {
    // Only a missing user maps to "can't debit"; a transport/5xx failure must NOT
    // be reported to the caller as insufficient credits (402) — surface it instead.
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }
}

/**
 * Atomically debits at most `maxAmount` credits, clamping at zero. Returns the
 * amount actually debited and the resulting balance, or null if the user is
 * missing. Uses an atomic decrement plus a compensating re-increment (never a
 * read-modify-write), so concurrent debits cannot lose updates.
 */
export async function decrementCreditsClamped(
  id: string,
  maxAmount: number,
): Promise<null | { balanceAfter: number; debited: number }> {
  if (!Number.isFinite(maxAmount) || maxAmount <= 0) {
    return null;
  }

  let row;

  try {
    row = await getServerTablesDb().decrementRowColumn({
      databaseId: databaseId(),
      tableId: TableId.users,
      rowId: id,
      column: "credits",
      value: maxAmount,
    });
  } catch (error) {
    if (isAppwriteNotFound(error)) {
      return null;
    }

    throw error;
  }

  const afterFullDebit = Number(row.credits ?? 0);

  if (afterFullDebit >= 0) {
    return { balanceAfter: afterFullDebit, debited: maxAmount };
  }

  // Overshot below zero — restore the overdraft so the balance lands at zero.
  const overdraft = -afterFullDebit;
  const balanceAfter = await incrementCredits(id, overdraft);

  return { balanceAfter, debited: maxAmount - overdraft };
}
