import { eq } from "drizzle-orm";

import { db } from "@/server/db";
import { creditTransactions, type UserRow, users } from "@/server/db/schema";
import { FREE_SIGNUP_CREDITS } from "@/server/modules/billing/credits-config";

import type { SubscriptionTier } from "@/server/modules/common/enums";

interface CreateUserInput {
  email: string;
  passwordHash: string;
  displayName?: string;
}

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(users)
      .values({
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        displayName: input.displayName ?? null,
        credits: FREE_SIGNUP_CREDITS,
      })
      .returning();

    if (row === undefined) {
      throw new Error("Failed to create user");
    }

    await tx.insert(creditTransactions).values({
      userId: row.id,
      amount: FREE_SIGNUP_CREDITS,
      reason: "signup_grant",
      balanceAfter: FREE_SIGNUP_CREDITS,
    });

    return row;
  });
}

export async function findByEmail(email: string): Promise<null | UserRow> {
  const row = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
  });

  return row ?? null;
}

export async function findById(id: string): Promise<null | UserRow> {
  const row = await db.query.users.findFirst({ where: eq(users.id, id) });

  return row ?? null;
}

export async function updateSubscriptionTier(
  userId: string,
  tier: SubscriptionTier,
  promoActivated = false,
): Promise<UserRow> {
  const [row] = await db
    .update(users)
    .set({
      subscriptionTier: tier,
      ...(promoActivated ? { promoCodeActivatedAt: new Date() } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();

  if (!row) {
    throw new Error(`User not found: ${userId}`);
  }

  return row;
}
