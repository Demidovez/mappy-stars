import { db } from "@/server/db";
import { subscriptions } from "@/server/db/schema";
import { BadRequestError } from "@/server/http/errors";
import { resolvePromoCode } from "@/server/modules/promocodes/promocodes-service";
import * as usersService from "@/server/modules/users/users-service";

export async function getCurrentPlan(userId: string) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError("User not found");
  }

  return {
    currentTier: user.subscriptionTier,
    promoCodeActivatedAt: user.promoCodeActivatedAt,
    availableTiers: ["FREE", "PLUS", "PRO"],
  };
}

export async function redeemPromoCode(userId: string, code: string) {
  const resolution = resolvePromoCode(code);

  if (!resolution) {
    throw new BadRequestError("Promo code is invalid");
  }

  const user = await usersService.updateSubscriptionTier(
    userId,
    resolution.tier,
    true,
  );

  await db.insert(subscriptions).values({
    userId,
    tier: resolution.tier,
    promoCode: resolution.code,
    source: "promo_code",
    status: "active",
  });

  return {
    success: true,
    currentTier: user.subscriptionTier,
    promoCode: resolution.code,
    activatedAt: user.promoCodeActivatedAt,
  };
}
