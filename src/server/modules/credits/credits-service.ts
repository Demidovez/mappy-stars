import { and, eq, gte, sql } from "drizzle-orm";

import { db } from "@/server/db";
import { creditTransactions, users } from "@/server/db/schema";
import { InsufficientCreditsError, NotFoundError } from "@/server/http/errors";

export type CreditReason = "export_debit" | "export_refund" | "plus_purchase" | "signup_grant" | "topup_purchase";

type Metadata = Record<string, unknown>;

/**
 * Adds `amount` credits to the user and records a ledger entry, atomically.
 * Returns the resulting balance.
 */
export async function grantCredits(
  userId: string,
  amount: number,
  reason: CreditReason,
  metadata: Metadata = {},
): Promise<number> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(users)
      .set({ credits: sql`${users.credits} + ${amount}`, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({ credits: users.credits });

    if (!row) {
      throw new NotFoundError("User not found");
    }

    await tx.insert(creditTransactions).values({
      userId,
      amount,
      reason,
      balanceAfter: row.credits,
      metadata,
    });

    return row.credits;
  });
}

/**
 * Subtracts `amount` credits, but only if the balance is sufficient (guarded by a
 * conditional UPDATE, so it is safe against concurrent debits). Records a ledger
 * entry and returns the resulting balance. Throws InsufficientCreditsError otherwise.
 */
export async function debitCredits(
  userId: string,
  amount: number,
  reason: CreditReason,
  metadata: Metadata = {},
): Promise<number> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(users)
      .set({ credits: sql`${users.credits} - ${amount}`, updatedAt: new Date() })
      .where(and(eq(users.id, userId), gte(users.credits, amount)))
      .returning({ credits: users.credits });

    if (!row) {
      throw new InsufficientCreditsError("Not enough credits");
    }

    await tx.insert(creditTransactions).values({
      userId,
      amount: -amount,
      reason,
      balanceAfter: row.credits,
      metadata,
    });

    return row.credits;
  });
}

export async function getBalance(userId: string): Promise<number> {
  const row = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { credits: true },
  });

  if (!row) {
    throw new NotFoundError("User not found");
  }

  return row.credits;
}
