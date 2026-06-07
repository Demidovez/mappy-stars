import { eq } from "drizzle-orm";

import { db } from "@/server/db";
import { type UserRow, users } from "@/server/db/schema";

import type { SubscriptionTier } from "@/server/modules/common/enums";

interface CreateUserInput {
  email: string;
  passwordHash: string;
  displayName?: string;
}

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  const [row] = await db
    .insert(users)
    .values({
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      displayName: input.displayName ?? null,
    })
    .returning();

  if (row === undefined) {
    throw new Error("Failed to create user");
  }

  return row;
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
