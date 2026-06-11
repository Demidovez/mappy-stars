import { db } from "@/server/db";
import { payments, subscriptions } from "@/server/db/schema";
import { BadRequestError } from "@/server/http/errors";
import { SubscriptionTier } from "@/server/modules/common/enums";
import * as creditsService from "@/server/modules/credits/credits-service";
import * as usersService from "@/server/modules/users/users-service";

import {
  getCreditsPricing,
  PLUS_PLAN_CREDITS,
  PLUS_PLAN_PRICE_USD,
  TOPUP_CREDITS_PER_UNIT,
  TOPUP_UNIT_PRICE_USD,
} from "./credits-config";
import { type CheckoutKind, getPaymentProvider } from "./payment-provider";
import { type CheckoutInputDto } from "./schemas";

export async function getCurrentPlan(userId: string) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError("User not found");
  }

  return {
    currentTier: user.subscriptionTier,
    credits: user.credits,
    availableTiers: ["FREE", "PLUS"],
    pricing: getCreditsPricing(),
  };
}

interface FulfillResult {
  creditsGranted: number;
  newBalance: number;
}

/**
 * Grants the entitlement for a paid purchase: Plus sets the tier and adds its
 * credit allotment; a top-up adds credits per unit. Always records a `payments`
 * row. Shared by the immediate (mock) path and, in future, the MoR webhook.
 */
async function fulfillPurchase(userId: string, kind: CheckoutKind, quantity: number): Promise<FulfillResult> {
  if (kind === "plus_plan") {
    await usersService.updateSubscriptionTier(userId, SubscriptionTier.Plus);

    const newBalance = await creditsService.grantCredits(userId, PLUS_PLAN_CREDITS, "plus_purchase");

    await db.insert(subscriptions).values({
      userId,
      tier: SubscriptionTier.Plus,
      source: "purchase",
      status: "active",
    });

    await db.insert(payments).values({
      userId,
      kind,
      quantity: 1,
      amountUsdCents: PLUS_PLAN_PRICE_USD * 100,
      creditsGranted: PLUS_PLAN_CREDITS,
    });

    return { creditsGranted: PLUS_PLAN_CREDITS, newBalance };
  }

  const creditsGranted = quantity * TOPUP_CREDITS_PER_UNIT;
  const newBalance = await creditsService.grantCredits(userId, creditsGranted, "topup_purchase", { quantity });

  await db.insert(payments).values({
    userId,
    kind,
    quantity,
    amountUsdCents: quantity * TOPUP_UNIT_PRICE_USD * 100,
    creditsGranted,
  });

  return { creditsGranted, newBalance };
}

export async function checkout(userId: string, dto: CheckoutInputDto) {
  const quantity = dto.kind === "credits_topup" ? (dto.quantity ?? 1) : 1;
  const provider = getPaymentProvider();
  const result = await provider.createCheckout({ userId, kind: dto.kind, quantity });

  if (result.status === "redirect") {
    return { status: "redirect" as const, redirectUrl: result.redirectUrl };
  }

  const { newBalance } = await fulfillPurchase(userId, dto.kind, quantity);
  const user = await usersService.findById(userId);

  return {
    status: "completed" as const,
    credits: newBalance,
    currentTier: user?.subscriptionTier ?? SubscriptionTier.Free,
  };
}
