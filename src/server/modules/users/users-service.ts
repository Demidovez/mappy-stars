import * as creditTransactionsRepo from "@/server/db/repositories/credit-transactions";
import * as usersRepo from "@/server/db/repositories/users";
import { FREE_SIGNUP_CREDITS } from "@/server/modules/billing/credits-config";

import type { UserRow } from "@/server/db/types";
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

async function findExistingUser(input: CreateUserInput): Promise<null | UserRow> {
  return (await usersRepo.findById(input.id)) ?? (await usersRepo.findByEmail(input.email));
}

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  try {
    const row = await usersRepo.insert({
      id: input.id,
      email: input.email,
      displayName: input.displayName ?? null,
      credits: FREE_SIGNUP_CREDITS,
    });

    await creditTransactionsRepo.insert({
      userId: row.id,
      amount: FREE_SIGNUP_CREDITS,
      reason: "signup_grant",
      balanceAfter: FREE_SIGNUP_CREDITS,
    });

    return row;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes("already exists") || error instanceof UserInsertConflictError) {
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
  return usersRepo.findByEmail(email);
}

export async function findById(id: string): Promise<null | UserRow> {
  return usersRepo.findById(id);
}

export async function updateSubscriptionTier(
  userId: string,
  tier: SubscriptionTier,
  promoActivated = false,
): Promise<UserRow> {
  return usersRepo.update(userId, {
    subscriptionTier: tier,
    ...(promoActivated ? { promoCodeActivatedAt: new Date() } : {}),
  });
}
