import { getFreemiusConfig } from "@/server/config/freemius";
import { BadRequestError, ForbiddenError } from "@/server/http/errors";
import { getFreemius } from "@/server/lib/freemius";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { fulfillPurchaseFromWebhook } from "./billing-service";
import {
  resolveCreditsPricing,
  resolvePlusCreditsFromPurchase,
  resolvePlusPaidAmountCents,
  resolveTopupCreditsFromPurchase,
  resolveTopupPaidAmountCents,
  resolveTopupQuantityFromPurchase,
} from "./freemius-pricing";

import type { CheckoutKind } from "./payment-provider";

function resolveCheckoutKind(planId: string): CheckoutKind | null {
  const config = getFreemiusConfig();

  if (planId === config.plusPlanId) {
    return "plus_plan";
  }

  if (planId === config.topupPlanId) {
    return "credits_topup";
  }

  return null;
}

export type FreemiusFulfillmentResult = {
  credits: number;
  creditsGranted: number;
  currentTier: string;
};

/** Fulfill a Freemius license (webhook or client sync after checkout). */
export async function fulfillFreemiusLicense(
  licenseId: string,
  options: { userId?: string } = {},
): Promise<FreemiusFulfillmentResult> {
  const freemius = getFreemius();
  const purchase = await freemius.purchase.retrievePurchase(licenseId);

  if (!purchase) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST, { detail: "Freemius purchase not found" });
  }

  const kind = resolveCheckoutKind(purchase.planId);

  if (!kind) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST, { detail: "Unknown Freemius plan" });
  }

  await resolveCreditsPricing();

  const credits =
    kind === "credits_topup" ? resolveTopupCreditsFromPurchase(purchase) : resolvePlusCreditsFromPurchase(purchase);

  const quantity = kind === "credits_topup" ? resolveTopupQuantityFromPurchase(purchase) : 1;

  const amountUsdCents =
    kind === "credits_topup"
      ? await resolveTopupPaidAmountCents(purchase, licenseId)
      : await resolvePlusPaidAmountCents(purchase, licenseId);

  const user = await usersService.findByEmail(purchase.email);

  if (!user) {
    throw new BadRequestError(API_ERROR.BILLING_USER_NOT_FOUND);
  }

  if (options.userId && user.id !== options.userId) {
    throw new ForbiddenError(API_ERROR.BILLING_SALE_WRONG_USER);
  }

  const { creditsGranted, newBalance } = await fulfillPurchaseFromWebhook(
    user.id,
    kind,
    quantity,
    licenseId,
    amountUsdCents,
    undefined,
    credits,
  );

  const updatedUser = await usersService.findById(user.id);

  return {
    creditsGranted,
    credits: newBalance,
    currentTier: updatedUser?.subscriptionTier ?? user.subscriptionTier,
  };
}
