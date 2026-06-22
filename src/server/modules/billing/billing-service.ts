import * as billingRepo from "@/server/db/repositories/billing";
import { BadRequestError } from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import { SubscriptionTier } from "@/server/modules/common/enums";
import * as creditsService from "@/server/modules/credits/credits-service";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { PLUS_PLAN_CREDITS, PLUS_PLAN_PRICE_USD, TOPUP_CREDITS_PER_UNIT, TOPUP_UNIT_PRICE_USD } from "./credits-config";
import { findTopupOption, resolveCreditsPricing, resolvePrimaryPlusPricingId } from "./freemius-pricing";
import { type CheckoutKind, getPaymentProvider } from "./payment-provider";
import { type CheckoutInputDto } from "./schemas";

const FREEMIUS_PROVIDER = "freemius";

function userCanTopupCredits(tier: SubscriptionTier): boolean {
  return tier !== SubscriptionTier.Free;
}

export async function getCurrentPlan(userId: string) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.BILLING_USER_NOT_FOUND);
  }

  return {
    currentTier: user.subscriptionTier,
    credits: user.credits,
    availableTiers: ["FREE", "PLUS"],
    pricing: await resolveCreditsPricing(),
  };
}

export async function getPublicPricing() {
  return resolveCreditsPricing();
}

interface FulfillOptions {
  amountUsdCents?: number;
  credits?: number;
  offerCode?: null | string;
  provider?: string;
  providerRef?: null | string;
}

interface FulfillResult {
  creditsGranted: number;
  newBalance: number;
}

async function fulfillPlusPlan(userId: string, options: FulfillOptions): Promise<FulfillResult> {
  const provider = options.provider ?? "mock";
  const providerRef = options.providerRef ?? null;
  const creditsGranted = options.credits ?? PLUS_PLAN_CREDITS;
  const amountUsdCents = options.amountUsdCents ?? PLUS_PLAN_PRICE_USD * 100;

  const purchaseMeta = {
    saleId: providerRef ?? undefined,
    offerCode: options.offerCode ?? undefined,
  };

  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.BILLING_USER_NOT_FOUND);
  }

  if (user.subscriptionTier === SubscriptionTier.Plus) {
    if (provider !== FREEMIUS_PROVIDER || !providerRef) {
      throw new BadRequestError(API_ERROR.BILLING_PLUS_ALREADY_ACTIVE);
    }

    const newBalance = await creditsService.grantCredits(userId, creditsGranted, "plus_purchase", {
      ...purchaseMeta,
      repeatPurchase: true,
    });

    await billingRepo.insertPayment({
      userId,
      kind: "plus_plan",
      quantity: 1,
      amountUsdCents,
      creditsGranted,
      provider,
      providerRef,
    });

    return { creditsGranted, newBalance };
  }

  await usersService.updateSubscriptionTier(userId, SubscriptionTier.Plus);
  await billingRepo.endActiveSubscriptions(userId);

  const newBalance = await creditsService.grantCredits(userId, creditsGranted, "plus_purchase", purchaseMeta);

  await billingRepo.insertSubscription({
    userId,
    tier: SubscriptionTier.Plus,
    source: "purchase",
    status: "active",
  });

  await billingRepo.insertPayment({
    userId,
    kind: "plus_plan",
    quantity: 1,
    amountUsdCents,
    creditsGranted,
    provider,
    providerRef,
  });

  return { creditsGranted, newBalance };
}

async function fulfillTopup(
  userId: string,
  quantity: number,
  options: FulfillOptions & { credits?: number } = {},
): Promise<FulfillResult> {
  const provider = options.provider ?? "mock";
  const providerRef = options.providerRef ?? null;
  const creditsGranted = options.credits ?? quantity * TOPUP_CREDITS_PER_UNIT;

  const amountUsdCents =
    options.amountUsdCents ??
    (options.credits
      ? Math.round((creditsGranted / TOPUP_CREDITS_PER_UNIT) * TOPUP_UNIT_PRICE_USD * 100)
      : quantity * TOPUP_UNIT_PRICE_USD * 100);

  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.BILLING_USER_NOT_FOUND);
  }

  if (!userCanTopupCredits(user.subscriptionTier)) {
    throw new BadRequestError(API_ERROR.BILLING_TOPUP_REQUIRES_PLUS);
  }

  const newBalance = await creditsService.grantCredits(userId, creditsGranted, "topup_purchase", {
    quantity,
    saleId: providerRef ?? undefined,
    offerCode: options.offerCode ?? undefined,
  });

  await billingRepo.insertPayment({
    userId,
    kind: "credits_topup",
    quantity,
    amountUsdCents,
    creditsGranted,
    provider,
    providerRef,
  });

  return { creditsGranted, newBalance };
}

async function fulfillPurchase(
  userId: string,
  kind: CheckoutKind,
  quantity: number,
  options: FulfillOptions & { credits?: number } = {},
): Promise<FulfillResult> {
  if (kind === "plus_plan") {
    return fulfillPlusPlan(userId, options);
  }

  return fulfillTopup(userId, quantity, options);
}

export async function fulfillPurchaseFromWebhook(
  userId: string,
  kind: CheckoutKind,
  quantity: number,
  providerRef: string,
  amountUsdCents: number,
  offerCode: null | string = null,
  credits?: number,
): Promise<FulfillResult> {
  // Serialize the check-then-grant per license so the Freemius webhook and the
  // client-side `/billing/sync` never both fulfill the same purchase (double
  // credits). The unique index on payments(provider, providerRef) is the
  // cross-instance backstop.
  return withKeyedLock(`fulfill:${FREEMIUS_PROVIDER}:${providerRef}`, async () => {
    const existing = await billingRepo.findPaymentByProviderRef(FREEMIUS_PROVIDER, providerRef);

    if (existing) {
      if (existing.userId !== userId) {
        throw new BadRequestError(API_ERROR.BILLING_SALE_WRONG_USER);
      }

      const newBalance = await creditsService.getBalance(userId);

      return { creditsGranted: existing.creditsGranted, newBalance };
    }

    return fulfillPurchase(userId, kind, quantity, {
      provider: FREEMIUS_PROVIDER,
      providerRef,
      amountUsdCents,
      offerCode,
      credits,
    });
  });
}

export async function revokePurchaseFromWebhook(saleId: string): Promise<void> {
  // Same lock key as fulfillment: serialize the status-check → clawback →
  // mark-refunded so concurrent/retried `license.deleted` deliveries can never
  // claw back the same purchase twice.
  await withKeyedLock(`fulfill:${FREEMIUS_PROVIDER}:${saleId}`, async () => {
    const payment = await billingRepo.findPaymentByProviderRef(FREEMIUS_PROVIDER, saleId);

    if (!payment || payment.status === "refunded") {
      return;
    }

    // Claim the refund first so a retried delivery early-returns above instead of
    // clawing back the credits a second time (which would over-debit the user).
    await billingRepo.updatePaymentStatus(payment.id, "refunded");

    const clawback = await creditsService.debitCreditsUpTo(payment.userId, payment.creditsGranted, "purchase_refund", {
      saleId,
      kind: payment.kind,
    });

    if (clawback.deficit > 0) {
      console.warn("[freemius-webhook] partial refund clawback", {
        saleId,
        userId: payment.userId,
        requested: payment.creditsGranted,
        debited: clawback.debited,
        deficit: clawback.deficit,
      });
    }

    if (payment.kind !== "plus_plan") {
      return;
    }

    // Only drop to Free when no other Plus purchase is still active — a user who
    // bought Plus more than once should keep the tier after one refund. Fall
    // back to downgrading if that lookup fails, never leaving a refunded user on
    // Plus by accident.
    let hasOtherActivePlus = false;

    try {
      hasOtherActivePlus = await billingRepo.hasCompletedPaymentOfKind(payment.userId, "plus_plan");
    } catch (error) {
      console.warn("[freemius-webhook] plus retention check failed; downgrading", {
        saleId,
        message: error instanceof Error ? error.message : String(error),
      });
    }

    if (!hasOtherActivePlus) {
      await usersService.updateSubscriptionTier(payment.userId, SubscriptionTier.Free);
      await billingRepo.endActiveSubscriptions(payment.userId);
    }
  });
}

export async function checkout(userId: string, dto: CheckoutInputDto) {
  const pricing = await resolveCreditsPricing();

  if (dto.kind === "credits_topup") {
    const user = await usersService.findById(userId);

    if (!user) {
      throw new BadRequestError(API_ERROR.BILLING_USER_NOT_FOUND);
    }

    if (!userCanTopupCredits(user.subscriptionTier)) {
      throw new BadRequestError(API_ERROR.BILLING_TOPUP_REQUIRES_PLUS);
    }
  }

  let quantity = 1;
  let pricingId: string | undefined;
  let topupCredits: number | undefined;
  let topupAmountUsdCents: number | undefined;

  if (dto.kind === "credits_topup") {
    if (dto.pricingId) {
      const option = findTopupOption(pricing, dto.pricingId);

      if (!option) {
        throw new BadRequestError(API_ERROR.BAD_REQUEST, { detail: "Unknown top-up pricing tier" });
      }

      pricingId = option.pricingId;
      topupCredits = option.credits;
      quantity = 1;
      topupAmountUsdCents = Math.round(option.priceUsd * 100);
    } else {
      quantity = dto.quantity ?? 1;
      topupCredits = quantity * TOPUP_CREDITS_PER_UNIT;
    }
  } else {
    pricingId = resolvePrimaryPlusPricingId();
  }

  const provider = getPaymentProvider();

  const result = await provider.createCheckout({
    userId,
    kind: dto.kind,
    quantity,
    pricingId,
    topupCredits,
  });

  if (result.status === "overlay") {
    return {
      status: "overlay" as const,
      checkoutOptions: result.checkoutOptions,
      freemiusClient: result.freemiusClient,
    };
  }

  const { newBalance } = await fulfillPurchase(userId, dto.kind, quantity, {
    credits: topupCredits,
    amountUsdCents: topupAmountUsdCents,
  });

  const user = await usersService.findById(userId);

  return {
    status: "completed" as const,
    credits: newBalance,
    currentTier: user?.subscriptionTier ?? SubscriptionTier.Free,
  };
}
