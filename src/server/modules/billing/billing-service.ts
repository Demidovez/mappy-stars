import * as billingRepo from "@/server/db/repositories/billing";
import { BadRequestError } from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import { SubscriptionTier } from "@/server/modules/common/enums";
import * as creditsService from "@/server/modules/credits/credits-service";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/error-codes";

import { PLUS_PLAN_CREDITS, PLUS_PLAN_PRICE_USD, TOPUP_CREDITS_PER_UNIT, TOPUP_UNIT_PRICE_USD } from "./credits-config";
import { findTopupOption, resolveCreditsPricing, resolvePrimaryPlusPricingId } from "./freemius-pricing";
import { type CheckoutKind, getPaymentProvider } from "./payment-provider";
import { type CheckoutInputDto } from "./schemas";

const FREEMIUS_PROVIDER = "freemius";

function userCanTopupCredits(tier: SubscriptionTier): boolean {
  return tier === SubscriptionTier.Plus;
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

/**
 * Credits + USD amount for a purchase. Computed once so the payment claim row and
 * the actual credit grant can never disagree.
 */
function resolveFulfillmentAmounts(
  kind: CheckoutKind,
  quantity: number,
  options: FulfillOptions,
): { amountUsdCents: number; creditsGranted: number } {
  if (kind === "plus_plan") {
    return {
      creditsGranted: options.credits ?? PLUS_PLAN_CREDITS,
      amountUsdCents: options.amountUsdCents ?? PLUS_PLAN_PRICE_USD * 100,
    };
  }

  const creditsGranted = options.credits ?? quantity * TOPUP_CREDITS_PER_UNIT;

  const amountUsdCents =
    options.amountUsdCents ??
    (options.credits
      ? Math.round((creditsGranted / TOPUP_CREDITS_PER_UNIT) * TOPUP_UNIT_PRICE_USD * 100)
      : quantity * TOPUP_UNIT_PRICE_USD * 100);

  return { creditsGranted, amountUsdCents };
}

/**
 * Grants Plus-plan credits and applies the subscription side effects. Does NOT
 * write the payment row — the caller records/claims payments so the unique-key
 * insert can act as an idempotency guard (see {@link fulfillPurchaseFromWebhook}).
 */
async function applyPlusPlanGrant(userId: string, options: FulfillOptions): Promise<FulfillResult> {
  const provider = options.provider ?? "mock";
  const providerRef = options.providerRef ?? null;
  const creditsGranted = options.credits ?? PLUS_PLAN_CREDITS;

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

  return { creditsGranted, newBalance };
}

/** Grants top-up credits. Does NOT write the payment row (see {@link applyPlusPlanGrant}). */
async function applyTopupGrant(
  userId: string,
  quantity: number,
  options: FulfillOptions & { credits?: number } = {},
): Promise<FulfillResult> {
  const providerRef = options.providerRef ?? null;
  const creditsGranted = options.credits ?? quantity * TOPUP_CREDITS_PER_UNIT;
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

  return { creditsGranted, newBalance };
}

function applyPurchaseGrant(
  userId: string,
  kind: CheckoutKind,
  quantity: number,
  options: FulfillOptions & { credits?: number } = {},
): Promise<FulfillResult> {
  if (kind === "plus_plan") {
    return applyPlusPlanGrant(userId, options);
  }

  return applyTopupGrant(userId, quantity, options);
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
  // Serialize per license so the Freemius webhook and client-side `/billing/sync`
  // never both fulfill the same purchase within a process. Across processes
  // (rolling deploy / replicas) the keyed lock doesn't apply, so we ALSO claim the
  // unique payments(provider, providerRef) row BEFORE granting: the grant only runs
  // for the caller that wins the insert, and a loser never touches the balance.
  return withKeyedLock(`fulfill:${FREEMIUS_PROVIDER}:${providerRef}`, async () => {
    const options: FulfillOptions = {
      provider: FREEMIUS_PROVIDER,
      providerRef,
      amountUsdCents,
      offerCode,
      credits,
    };

    const amounts = resolveFulfillmentAmounts(kind, quantity, options);
    const existing = await billingRepo.findPaymentByProviderRef(FREEMIUS_PROVIDER, providerRef);

    if (existing && existing.userId !== userId) {
      throw new BadRequestError(API_ERROR.BILLING_SALE_WRONG_USER);
    }

    // A completed (or refunded) row means the purchase was already fulfilled — never re-grant.
    if (existing && existing.status !== "pending") {
      return { creditsGranted: existing.creditsGranted, newBalance: await creditsService.getBalance(userId) };
    }

    // `existing` here is a leftover `pending` claim from an attempt that crashed
    // before granting; resume it. Otherwise stake a new claim.
    let claim = existing;

    if (!claim) {
      claim = await billingRepo.insertPaymentClaim({
        userId,
        kind,
        quantity,
        amountUsdCents: amounts.amountUsdCents,
        creditsGranted: amounts.creditsGranted,
        provider: FREEMIUS_PROVIDER,
        providerRef,
        status: "pending",
      });

      // Lost the claim to a concurrent delivery on another instance — it will grant.
      if (!claim) {
        const winner = await billingRepo.findPaymentByProviderRef(FREEMIUS_PROVIDER, providerRef);

        if (winner && winner.userId !== userId) {
          throw new BadRequestError(API_ERROR.BILLING_SALE_WRONG_USER);
        }

        return {
          creditsGranted: winner?.creditsGranted ?? amounts.creditsGranted,
          newBalance: await creditsService.getBalance(userId),
        };
      }
    }

    const result = await applyPurchaseGrant(userId, kind, quantity, options);

    await billingRepo.updatePaymentStatus(claim.id, "completed");

    return result;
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

  const grantOptions: FulfillOptions & { credits?: number } = {
    credits: topupCredits,
    amountUsdCents: topupAmountUsdCents,
  };

  const amounts = resolveFulfillmentAmounts(dto.kind, quantity, grantOptions);
  const { newBalance } = await applyPurchaseGrant(userId, dto.kind, quantity, grantOptions);

  // Non-Freemius (mock/dev) checkout: no providerRef to dedupe on, so record the
  // payment directly after granting.
  await billingRepo.insertPayment({
    userId,
    kind: dto.kind,
    quantity,
    amountUsdCents: amounts.amountUsdCents,
    creditsGranted: amounts.creditsGranted,
  });

  const user = await usersService.findById(userId);

  return {
    status: "completed" as const,
    credits: newBalance,
    currentTier: user?.subscriptionTier ?? SubscriptionTier.Free,
  };
}
