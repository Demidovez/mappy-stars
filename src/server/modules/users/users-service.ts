import * as creditTransactionsRepo from "@/server/db/repositories/credit-transactions";
import * as usersRepo from "@/server/db/repositories/users";
import { ConflictError } from "@/server/http/errors";
import { FREE_SIGNUP_CREDITS } from "@/server/modules/billing/credits-config";
import { sendNewUserRegistrationAlert } from "@/server/modules/notifications/notifications-service";
import { resolveAvatarUrlFromGoogle } from "@/shared/lib/avatar-url";
import { API_ERROR } from "@/shared/lib/error-codes";
import { pickRandomAvatarColor } from "@/shared/lib/user-avatar";

import { normalizeEmail } from "./normalize-email";

import type { UserRow } from "@/server/db/types";
import type { SubscriptionTier } from "@/server/modules/common/enums";

interface CreateUserInput {
  email: string;
  id: string;
  avatarUrl?: string;
  displayName?: string;
}

class UserInsertConflictError extends Error {
  constructor() {
    super("User insert conflict");
    this.name = "UserInsertConflictError";
  }
}

function normalizeInput(input: CreateUserInput): CreateUserInput {
  return {
    ...input,
    email: normalizeEmail(input.email),
  };
}

async function findExistingUser(input: CreateUserInput): Promise<null | UserRow> {
  const byId = await usersRepo.findById(input.id);
  const byEmail = await usersRepo.findByEmail(input.email);

  if (byId && byEmail && byId.id !== byEmail.id) {
    throw new ConflictError(API_ERROR.ACCOUNT_EMAIL_LINKED);
  }

  return byId ?? byEmail;
}

async function ensureSignupGrant(userId: string): Promise<void> {
  if (await creditTransactionsRepo.hasTransaction(userId, "signup_grant")) {
    return;
  }

  const user = await usersRepo.findById(userId);

  if (!user) {
    return;
  }

  await creditTransactionsRepo.insert({
    userId,
    amount: FREE_SIGNUP_CREDITS,
    reason: "signup_grant",
    balanceAfter: user.credits,
  });
}

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  const normalized = normalizeInput(input);

  try {
    const row = await usersRepo.insert({
      id: normalized.id,
      email: normalized.email,
      avatarColor: pickRandomAvatarColor(),
      avatarUrl: normalized.avatarUrl ?? null,
      displayName: normalized.displayName ?? null,
      credits: FREE_SIGNUP_CREDITS,
    });

    await ensureSignupGrant(row.id);

    void sendNewUserRegistrationAlert({
      displayName: row.displayName,
      email: row.email,
      userId: row.id,
    }).catch((error: unknown) => {
      console.warn("[users] registration Telegram alert failed:", error);
    });

    return row;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes("already exists") || error instanceof UserInsertConflictError) {
      const existing = await findExistingUser(normalized);

      if (existing) {
        await ensureSignupGrant(existing.id);

        return existing;
      }
    }

    throw error;
  }
}

export async function updateDisplayName(userId: string, displayName: string): Promise<UserRow> {
  return usersRepo.update(userId, { displayName });
}

export async function ensureUser(input: CreateUserInput): Promise<UserRow> {
  const normalized = normalizeInput(input);
  const existing = await findExistingUser(normalized);

  if (existing) {
    if (existing.id !== normalized.id) {
      throw new ConflictError(API_ERROR.ACCOUNT_EMAIL_LINKED);
    }

    const patch: {
      avatarUrl?: null | string;
      displayName?: string;
    } = {};

    if (normalized.displayName && normalized.displayName !== existing.displayName) {
      patch.displayName = normalized.displayName;
    }

    const nextAvatarUrl = resolveAvatarUrlFromGoogle(existing.avatarUrl, normalized.avatarUrl);

    if (nextAvatarUrl !== undefined && nextAvatarUrl !== existing.avatarUrl) {
      patch.avatarUrl = nextAvatarUrl;
    }

    if (Object.keys(patch).length > 0) {
      return usersRepo.update(existing.id, patch);
    }

    return existing;
  }

  return createUser(normalized);
}

export async function findByEmail(email: string): Promise<null | UserRow> {
  return usersRepo.findByEmail(normalizeEmail(email));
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
