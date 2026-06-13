import { eq } from "drizzle-orm";

import { db } from "@/server/db";
import { creditTransactions, type UserRow, users } from "@/server/db/schema";
import { FREE_SIGNUP_CREDITS } from "@/server/modules/billing/credits-config";

import type { SubscriptionTier } from "@/server/modules/common/enums";

interface CreateUserInput {
  email: string;
  id: string;
  displayName?: string;
}

class UserInsertConflictError extends Error {
  constructor() {
    super("User insert conflict");
    this.name = "UserInsertConflictError";
  }
}

function isUniqueViolation(error: unknown): boolean {
  const cause = error instanceof Error && "cause" in error ? error.cause : error;

  return (
    typeof cause === "object" && cause !== null && "code" in cause && (cause as { code?: string }).code === "23505"
  );
}

async function findExistingUser(input: CreateUserInput): Promise<null | UserRow> {
  return (await findById(input.id)) ?? (await findByEmail(input.email));
}

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  try {
    return await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(users)
        .values({
          id: input.id,
          email: input.email.toLowerCase(),
          displayName: input.displayName ?? null,
          credits: FREE_SIGNUP_CREDITS,
        })
        .onConflictDoNothing({ target: users.id })
        .returning();

      if (!row) {
        throw new UserInsertConflictError();
      }

      await tx.insert(creditTransactions).values({
        userId: row.id,
        amount: FREE_SIGNUP_CREDITS,
        reason: "signup_grant",
        balanceAfter: FREE_SIGNUP_CREDITS,
      });

      return row;
    });
  } catch (error) {
    if (error instanceof UserInsertConflictError || isUniqueViolation(error)) {
      const existing = await findExistingUser(input);

      if (existing) {
        return existing;
      }
    }

    throw error;
  }
}

export async function ensureUser(input: CreateUserInput): Promise<UserRow> {
  const existing = await findExistingUser(input);

  if (existing) {
    return existing;
  }

  return createUser(input);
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
