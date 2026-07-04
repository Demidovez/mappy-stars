import { AppwriteException, ID, Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";
import { TableId } from "@/server/db/tables";

import type { PaymentRow, SubscriptionRow } from "@/server/db/types";
import type { SubscriptionTier } from "@/server/modules/common/enums";

function databaseId(): string {
  return getAppwriteDatabaseId();
}

function parseSubscription(row: AppwriteRow): SubscriptionRow {
  const base = mapRow<SubscriptionRow>(row);

  return {
    ...base,
    userId: String(row.userId ?? ""),
    tier: base.tier,
    status: String(row.status ?? "active"),
    source: String(row.source ?? "promo_code"),
    promoCode: (row.promoCode as null | string | undefined) ?? null,
    startedAt: rowParsers.parseDate(row.startedAt ?? row.$createdAt),
    endedAt: rowParsers.parseNullableDate(row.endedAt),
    createdAt: rowParsers.parseDate(row.$createdAt),
  };
}

function parsePayment(row: AppwriteRow): PaymentRow {
  const base = mapRow<PaymentRow>(row);

  return {
    ...base,
    userId: String(row.userId ?? ""),
    kind: String(row.kind ?? ""),
    quantity: Number(row.quantity ?? 1),
    amountUsdCents: Number(row.amountUsdCents ?? 0),
    creditsGranted: Number(row.creditsGranted ?? 0),
    provider: String(row.provider ?? "mock"),
    providerRef: (row.providerRef as null | string | undefined) ?? null,
    status: String(row.status ?? "completed"),
    createdAt: rowParsers.parseDate(row.$createdAt),
  };
}

export async function findActiveSubscription(userId: string): Promise<null | SubscriptionRow> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.subscriptions,
    queries: [Query.equal("userId", userId), Query.equal("status", "active"), Query.limit(1)],
  });

  const row = result.rows[0];

  return row ? parseSubscription(row) : null;
}

export async function endActiveSubscriptions(userId: string): Promise<void> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.subscriptions,
    queries: [Query.equal("userId", userId), Query.equal("status", "active"), Query.limit(100)],
  });

  const endedAt = new Date();

  await Promise.all(
    result.rows.map((row) =>
      getServerTablesDb().updateRow({
        databaseId: databaseId(),
        tableId: TableId.subscriptions,
        rowId: row.$id,
        data: toRowData({
          status: "ended",
          endedAt,
        }),
      }),
    ),
  );
}

export async function insertSubscription(input: {
  tier: SubscriptionTier;
  userId: string;
  promoCode?: null | string;
  source?: string;
  status?: string;
}): Promise<SubscriptionRow> {
  const now = new Date();

  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.subscriptions,
    rowId: ID.unique(),
    data: toRowData({
      userId: input.userId,
      tier: input.tier,
      status: input.status ?? "active",
      source: input.source ?? "promo_code",
      promoCode: input.promoCode ?? null,
      startedAt: now,
      endedAt: null,
      createdAt: now,
    }),
  });

  return parseSubscription(row);
}

export async function findPaymentByProviderRef(provider: string, providerRef: string): Promise<null | PaymentRow> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.payments,
    queries: [Query.equal("provider", provider), Query.equal("providerRef", providerRef), Query.limit(1)],
  });

  const row = result.rows[0];

  return row ? parsePayment(row) : null;
}

export async function hasCompletedPaymentOfKind(userId: string, kind: string): Promise<boolean> {
  const result = await getServerTablesDb().listRows({
    databaseId: databaseId(),
    tableId: TableId.payments,
    queries: [
      Query.equal("userId", userId),
      Query.equal("kind", kind),
      Query.equal("status", "completed"),
      Query.limit(1),
    ],
  });

  return result.rows.length > 0;
}

export async function insertPayment(input: {
  amountUsdCents: number;
  creditsGranted: number;
  kind: string;
  quantity: number;
  userId: string;
  provider?: string;
  providerRef?: null | string;
  status?: string;
}): Promise<PaymentRow> {
  const row = await getServerTablesDb().createRow({
    databaseId: databaseId(),
    tableId: TableId.payments,
    rowId: ID.unique(),
    data: toRowData({
      ...input,
      provider: input.provider ?? "mock",
      providerRef: input.providerRef ?? null,
      status: input.status ?? "completed",
      createdAt: new Date(),
    }),
  });

  return parsePayment(row);
}

/**
 * Inserts a payment row, returning `null` if the `uniq_provider_ref` unique index
 * rejects it (a row for this provider+providerRef already exists). Used as an
 * idempotency claim: the winning caller inserts first, then grants credits, so a
 * concurrent delivery on another instance can never double-grant.
 */
export async function insertPaymentClaim(input: {
  amountUsdCents: number;
  creditsGranted: number;
  kind: string;
  quantity: number;
  userId: string;
  provider?: string;
  providerRef?: null | string;
  status?: string;
}): Promise<null | PaymentRow> {
  try {
    return await insertPayment(input);
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 409) {
      return null;
    }

    throw error;
  }
}

export async function updatePaymentStatus(paymentId: string, status: string): Promise<PaymentRow> {
  const row = await getServerTablesDb().updateRow({
    databaseId: databaseId(),
    tableId: TableId.payments,
    rowId: paymentId,
    data: toRowData({ status }),
  });

  return parsePayment(row);
}
