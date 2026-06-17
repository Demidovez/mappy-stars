import * as creditTransactionsRepo from "@/server/db/repositories/credit-transactions";
import * as usersRepo from "@/server/db/repositories/users";
import { BadRequestError, InsufficientCreditsError, NotFoundError } from "@/server/http/errors";

export type CreditReason =
  | "export_debit"
  | "export_refund"
  | "plus_purchase"
  | "purchase_refund"
  | "signup_grant"
  | "topup_purchase";

type Metadata = Record<string, unknown>;

function assertPositiveAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new BadRequestError("Credit amount must be positive");
  }
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: CreditReason,
  metadata: Metadata = {},
): Promise<number> {
  assertPositiveAmount(amount);

  const balanceAfter = await usersRepo.incrementCredits(userId, amount);
  const user = await usersRepo.findById(userId);

  if (!user) {
    throw new NotFoundError("User not found");
  }

  await creditTransactionsRepo.insert({
    userId,
    amount,
    reason,
    balanceAfter,
    metadata,
  });

  return balanceAfter;
}

export async function debitCredits(
  userId: string,
  amount: number,
  reason: CreditReason,
  metadata: Metadata = {},
): Promise<number> {
  assertPositiveAmount(amount);

  const balanceAfter = await usersRepo.decrementCreditsIfEnough(userId, amount);

  if (balanceAfter === null) {
    throw new InsufficientCreditsError("Not enough credits");
  }

  await creditTransactionsRepo.insert({
    userId,
    amount: -amount,
    reason,
    balanceAfter,
    metadata,
  });

  return balanceAfter;
}

export async function getBalance(userId: string): Promise<number> {
  const user = await usersRepo.findById(userId);

  if (!user) {
    throw new NotFoundError("User not found");
  }

  return user.credits;
}

export interface DebitUpToResult {
  balanceAfter: number;
  debited: number;
  deficit: number;
}

/** Debits at most `maxAmount` credits; never goes below zero. */
export async function debitCreditsUpTo(
  userId: string,
  maxAmount: number,
  reason: CreditReason,
  metadata: Metadata = {},
): Promise<DebitUpToResult> {
  assertPositiveAmount(maxAmount);

  const user = await usersRepo.findById(userId);

  if (!user) {
    throw new NotFoundError("User not found");
  }

  const debited = Math.min(user.credits, maxAmount);
  const deficit = maxAmount - debited;
  const balanceAfter = user.credits - debited;

  if (debited > 0) {
    await usersRepo.update(userId, { credits: balanceAfter });
  }

  if (debited > 0) {
    await creditTransactionsRepo.insert({
      userId,
      amount: -debited,
      reason,
      balanceAfter,
      metadata: { ...metadata, requestedClawback: maxAmount, clawbackDeficit: deficit },
    });
  }

  return { debited, deficit, balanceAfter };
}
