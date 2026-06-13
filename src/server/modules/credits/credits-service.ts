import * as creditTransactionsRepo from "@/server/db/repositories/credit-transactions";
import * as usersRepo from "@/server/db/repositories/users";
import { InsufficientCreditsError, NotFoundError } from "@/server/http/errors";

export type CreditReason = "export_debit" | "export_refund" | "plus_purchase" | "signup_grant" | "topup_purchase";

type Metadata = Record<string, unknown>;

export async function grantCredits(
  userId: string,
  amount: number,
  reason: CreditReason,
  metadata: Metadata = {},
): Promise<number> {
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
