import { idToString, isIdsEqual, type PricingData, type PricingEntity, type PurchaseInfo } from "@freemius/sdk";

import { getFreemiusConfig, getPaymentProviderName, isFreemiusConfigured } from "@/server/config/freemius";
import { getFreemius } from "@/server/lib/freemius";

import {
  type CreditsPricing,
  getCreditsPricingFallback,
  PLUS_PLAN_CREDITS,
  PLUS_PLAN_PRICE_USD,
  TOPUP_CREDITS_PER_UNIT,
  TOPUP_UNIT_PRICE_USD,
  type TopupPricingOption,
} from "./credits-config";

type PricedPlan = PricingData["plans"][number];

const CACHE_TTL_MS = 10 * 60 * 1000;
const TOPUP_DISPLAY_CURRENCY = "usd";

type TopupPricingTier = TopupPricingOption & {
  currency: string;
};

type PlusPricingTier = {
  credits: number;
  currency: string;
  priceUsd: number;
  pricingId: string;
};

/** Plus is sold as a single license; Freemius `quota` on the license is the license count, not credits. */
const PLUS_LICENSE_QUOTA_MAX = 10;

let cachedPricing: CreditsPricing | null = null;
let cachedTopupTiersByPricingId = new Map<string, TopupPricingTier>();
let cachedPlusTiersByPricingId = new Map<string, PlusPricingTier>();
let cachedTopupTiersSnapshot: TopupPricingTier[] = [];
let cachedPlusTiersSnapshot: PlusPricingTier[] = [];
let cachedAt = 0;

function normalizeCurrency(currency: PricingEntity["currency"]): string {
  return (currency ?? TOPUP_DISPLAY_CURRENCY).toLowerCase();
}

function isUsdPricing(entry: PricingEntity): boolean {
  return normalizeCurrency(entry.currency) === TOPUP_DISPLAY_CURRENCY;
}

function extractLifetimePriceUsd(plan: null | PricedPlan | undefined): null | number {
  const pricing = plan?.pricing?.find(
    (entry: PricingEntity) => isUsdPricing(entry) && typeof entry.lifetime_price === "number",
  );

  if (typeof pricing?.lifetime_price !== "number") {
    return null;
  }

  return pricing.lifetime_price;
}

function findPlanById(plans: PricingData["plans"], planId: string): null | PricedPlan {
  return plans.find((plan) => plan.id !== undefined && isIdsEqual(plan.id, planId)) ?? null;
}

function parseCreditsFromText(text: string): null | number {
  const normalized = text.replace(/,/g, "");
  const match = normalized.match(/\d+/);

  if (!match) {
    return null;
  }

  const value = Number.parseInt(match[0], 10);

  return Number.isFinite(value) && value > 0 ? value : null;
}

function extractCreditsFromPlanFeatures(plan: null | PricedPlan | undefined): null | number {
  for (const feature of plan?.features ?? []) {
    const title = (feature.title ?? "").toLowerCase();

    if (!title.includes("credit")) {
      continue;
    }

    const parsed = parseCreditsFromText(feature.value ?? "");

    if (parsed) {
      return parsed;
    }
  }

  return null;
}

function extractPlusCreditsFromPlan(plan: null | PricedPlan | undefined): null | number {
  const fromFeatures = extractCreditsFromPlanFeatures(plan);

  if (fromFeatures) {
    return fromFeatures;
  }

  const pricing = plan?.pricing?.find(
    (entry: PricingEntity) =>
      isUsdPricing(entry) &&
      typeof entry.lifetime_price === "number" &&
      typeof entry.licenses === "number" &&
      entry.licenses > PLUS_LICENSE_QUOTA_MAX,
  );

  if (typeof pricing?.licenses === "number") {
    return pricing.licenses;
  }

  return null;
}

function extractPlusTiers(plan: null | PricedPlan | undefined, credits: number): PlusPricingTier[] {
  if (!plan?.pricing?.length) {
    return [];
  }

  return plan.pricing
    .filter(
      (entry: PricingEntity) =>
        !entry.is_hidden && entry.id !== undefined && typeof entry.lifetime_price === "number" && isUsdPricing(entry),
    )
    .map((entry: PricingEntity) => ({
      credits,
      currency: normalizeCurrency(entry.currency),
      priceUsd: entry.lifetime_price!,
      pricingId: idToString(entry.id!),
    }));
}

function rememberPlusTiers(tiers: PlusPricingTier[]): void {
  cachedPlusTiersByPricingId = new Map(tiers.map((tier) => [tier.pricingId, tier]));
  cachedPlusTiersSnapshot = tiers;
}

function isTopupPricingTierEntry(entry: PricingEntity): boolean {
  if (entry.is_hidden || entry.id === undefined) {
    return false;
  }

  const hasLifetimePrice = typeof entry.lifetime_price === "number";
  const hasLicenseQuota = typeof entry.licenses === "number" && entry.licenses > 0;

  return hasLifetimePrice && hasLicenseQuota;
}

function extractTopupTiers(plan: null | PricedPlan | undefined): TopupPricingTier[] {
  if (!plan?.pricing?.length) {
    return [];
  }

  return plan.pricing
    .filter(isTopupPricingTierEntry)
    .map((entry: PricingEntity) => ({
      credits: entry.licenses!,
      currency: normalizeCurrency(entry.currency),
      priceUsd: entry.lifetime_price!,
      pricingId: idToString(entry.id!),
    }))
    .sort((left, right) => left.credits - right.credits);
}

function extractUsdTopupOptions(tiers: TopupPricingTier[]): TopupPricingOption[] {
  const seenCredits = new Set<number>();

  return tiers
    .filter((tier) => tier.currency === TOPUP_DISPLAY_CURRENCY)
    .filter((tier) => {
      if (seenCredits.has(tier.credits)) {
        return false;
      }

      seenCredits.add(tier.credits);

      return true;
    })
    .map(({ credits, priceUsd, pricingId }) => ({ credits, priceUsd, pricingId }));
}

function rememberTopupTiers(tiers: TopupPricingTier[]): void {
  cachedTopupTiersByPricingId = new Map(tiers.map((tier) => [tier.pricingId, tier]));
  cachedTopupTiersSnapshot = tiers;
}

/** Keep tier lookup maps in sync when returning cached pricing without a Freemius refetch. */
function restoreTierCachesFromPricing(pricing: CreditsPricing): void {
  if (cachedTopupTiersSnapshot.length > 0) {
    rememberTopupTiers(cachedTopupTiersSnapshot);
  } else {
    rememberTopupTiers(
      pricing.topupOptions.length > 0
        ? pricing.topupOptions.map((option) => ({
            ...option,
            currency: TOPUP_DISPLAY_CURRENCY,
          }))
        : [
            {
              credits: pricing.topupCredits,
              currency: TOPUP_DISPLAY_CURRENCY,
              priceUsd: pricing.topupUnitPriceUsd,
              pricingId: "",
            },
          ],
    );
  }

  if (cachedPlusTiersSnapshot.length > 0) {
    rememberPlusTiers(cachedPlusTiersSnapshot);
  } else {
    rememberPlusTiers([
      {
        credits: pricing.plusCredits,
        currency: TOPUP_DISPLAY_CURRENCY,
        priceUsd: pricing.plusPriceUsd,
        pricingId: "",
      },
    ]);
  }
}

function findCachedTierByPricingId<T extends { pricingId: string }>(
  tiersByPricingId: Map<string, T>,
  pricingId: string,
): null | T {
  const normalizedId = idToString(pricingId);
  const direct = tiersByPricingId.get(normalizedId) ?? tiersByPricingId.get(pricingId);

  if (direct) {
    return direct;
  }

  for (const tier of tiersByPricingId.values()) {
    if (isIdsEqual(tier.pricingId, pricingId)) {
      return tier;
    }
  }

  return null;
}

export function findTopupOption(pricing: CreditsPricing, pricingId: string): null | TopupPricingOption {
  return pricing.topupOptions.find((option) => isIdsEqual(option.pricingId, pricingId)) ?? null;
}

export function findTopupTierByPricingId(pricingId: string): null | TopupPricingTier {
  return findCachedTierByPricingId(cachedTopupTiersByPricingId, pricingId);
}

export function findPlusTierByPricingId(pricingId: string): null | PlusPricingTier {
  return findCachedTierByPricingId(cachedPlusTiersByPricingId, pricingId);
}

/** Active USD lifetime pricing tier for Plus checkout (required after Freemius price changes). */
export function resolvePrimaryPlusPricingId(): string | undefined {
  const tier =
    cachedPlusTiersSnapshot.find((entry) => entry.currency === TOPUP_DISPLAY_CURRENCY && entry.pricingId) ??
    cachedPlusTiersSnapshot[0];

  return tier?.pricingId || undefined;
}

/** Credits to grant from the license Freemius created after checkout (actual purchase, not modal preselection). */
export function resolveTopupCreditsFromPurchase(purchase: PurchaseInfo): number {
  const tier = findTopupTierByPricingId(purchase.pricingId);

  if (tier) {
    return tier.credits;
  }

  const quota = purchase.quota;

  if (quota !== null && quota > 0) {
    return quota * TOPUP_CREDITS_PER_UNIT;
  }

  return TOPUP_CREDITS_PER_UNIT;
}

/** Pack count for payment records (1 per pricing tier; otherwise Freemius `quota` is license/pack count). */
export function resolveTopupQuantityFromPurchase(purchase: PurchaseInfo): number {
  if (findTopupTierByPricingId(purchase.pricingId)) {
    return 1;
  }

  const quota = purchase.quota;

  if (quota !== null && quota > 0) {
    return quota;
  }

  return 1;
}

/** Credits to grant for a Plus purchase (from Freemius license quota or plan tier, not UI copy). */
export function resolvePlusCreditsFromPurchase(purchase: PurchaseInfo): number {
  const tier = findPlusTierByPricingId(purchase.pricingId);
  const fallbackCredits = cachedPricing?.plusCredits ?? PLUS_PLAN_CREDITS;

  if (tier) {
    return tier.credits;
  }

  const quota = purchase.quota;

  if (quota !== null && quota > 0 && quota <= PLUS_LICENSE_QUOTA_MAX) {
    return fallbackCredits;
  }

  return fallbackCredits;
}

export async function resolveTopupPaidAmountCents(purchase: PurchaseInfo, licenseId: string): Promise<number> {
  if (purchase.initialAmount !== null && purchase.initialAmount > 0) {
    return Math.round(purchase.initialAmount * 100);
  }

  const freemius = getFreemius();
  const payments = await freemius.api.user.retrievePayments(purchase.userId, undefined, { count: 25 });
  const payment = payments.find((entry) => entry.license_id !== undefined && isIdsEqual(entry.license_id, licenseId));

  if (typeof payment?.gross === "number" && payment.gross > 0) {
    return Math.round(payment.gross * 100);
  }

  const tier = findTopupTierByPricingId(purchase.pricingId);

  if (tier) {
    return Math.round(tier.priceUsd * 100);
  }

  return TOPUP_UNIT_PRICE_USD * 100;
}

export async function resolvePlusPaidAmountCents(purchase: PurchaseInfo, licenseId: string): Promise<number> {
  if (purchase.initialAmount !== null && purchase.initialAmount > 0) {
    return Math.round(purchase.initialAmount * 100);
  }

  const freemius = getFreemius();
  const payments = await freemius.api.user.retrievePayments(purchase.userId, undefined, { count: 25 });
  const payment = payments.find((entry) => entry.license_id !== undefined && isIdsEqual(entry.license_id, licenseId));

  if (typeof payment?.gross === "number" && payment.gross > 0) {
    return Math.round(payment.gross * 100);
  }

  const tier = findPlusTierByPricingId(purchase.pricingId);

  if (tier) {
    return Math.round(tier.priceUsd * 100);
  }

  return Math.round((cachedPricing?.plusPriceUsd ?? PLUS_PLAN_PRICE_USD) * 100);
}

export async function resolveCreditsPricing(): Promise<CreditsPricing> {
  const fallback = getCreditsPricingFallback();

  if (getPaymentProviderName() !== "freemius" || !isFreemiusConfigured()) {
    rememberTopupTiers(
      fallback.topupOptions.map((option) => ({
        ...option,
        currency: TOPUP_DISPLAY_CURRENCY,
      })),
    );
    rememberPlusTiers([
      {
        credits: fallback.plusCredits,
        currency: TOPUP_DISPLAY_CURRENCY,
        priceUsd: fallback.plusPriceUsd,
        pricingId: "",
      },
    ]);

    return fallback;
  }

  if (cachedPricing && Date.now() - cachedAt < CACHE_TTL_MS) {
    restoreTierCachesFromPricing(cachedPricing);

    return cachedPricing;
  }

  try {
    const config = getFreemiusConfig();
    const freemius = getFreemius();
    const data = await freemius.pricing.retrieve(config.topupPlanId);
    const plans = data.plans;
    const plusPlan = findPlanById(plans, config.plusPlanId);
    const topupPlan = findPlanById(plans, config.topupPlanId) ?? data.topupPlan ?? null;
    const plusPriceUsd = extractLifetimePriceUsd(plusPlan);
    const plusCredits = extractPlusCreditsFromPlan(plusPlan) ?? fallback.plusCredits;
    const allTopupTiers = extractTopupTiers(topupPlan);
    const topupOptions = extractUsdTopupOptions(allTopupTiers);
    const smallestTopup = topupOptions[0];
    const topupUnitPriceUsd = smallestTopup?.priceUsd ?? extractLifetimePriceUsd(topupPlan);
    const plusTiers = extractPlusTiers(plusPlan, plusCredits);

    rememberTopupTiers(
      allTopupTiers.length > 0
        ? allTopupTiers
        : fallback.topupOptions.map((option) => ({
            ...option,
            currency: TOPUP_DISPLAY_CURRENCY,
          })),
    );
    rememberPlusTiers(
      plusTiers.length > 0
        ? plusTiers
        : [
            {
              credits: plusCredits,
              currency: TOPUP_DISPLAY_CURRENCY,
              priceUsd: plusPriceUsd ?? fallback.plusPriceUsd,
              pricingId: "",
            },
          ],
    );

    const pricing: CreditsPricing = {
      ...fallback,
      plusCredits,
      plusPriceUsd: plusPriceUsd ?? fallback.plusPriceUsd,
      topupCredits: smallestTopup?.credits ?? fallback.topupCredits,
      topupOptions: topupOptions.length > 0 ? topupOptions : fallback.topupOptions,
      topupUnitPriceUsd: topupUnitPriceUsd ?? fallback.topupUnitPriceUsd,
    };

    cachedPricing = pricing;
    cachedAt = Date.now();

    return pricing;
  } catch (error) {
    console.warn("[freemius-pricing] failed to fetch plan prices, using fallback", error);

    rememberTopupTiers(
      fallback.topupOptions.map((option) => ({
        ...option,
        currency: TOPUP_DISPLAY_CURRENCY,
      })),
    );
    rememberPlusTiers([
      {
        credits: fallback.plusCredits,
        currency: TOPUP_DISPLAY_CURRENCY,
        priceUsd: fallback.plusPriceUsd,
        pricingId: "",
      },
    ]);

    return fallback;
  }
}
