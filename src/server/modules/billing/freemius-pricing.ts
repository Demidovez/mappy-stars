import { isIdsEqual, type PricingData, type PricingEntity } from "@freemius/sdk";

import { getFreemiusConfig, getPaymentProviderName, isFreemiusConfigured } from "@/server/config/freemius";
import { getFreemius } from "@/server/lib/freemius";

import { type CreditsPricing, getCreditsPricingFallback } from "./credits-config";

type PricedPlan = PricingData["plans"][number];

const CACHE_TTL_MS = 10 * 60 * 1000;

let cachedPricing: CreditsPricing | null = null;
let cachedAt = 0;

function extractLifetimePriceUsd(plan: null | PricedPlan | undefined): null | number {
  const pricing = plan?.pricing?.find((entry: PricingEntity) => typeof entry.lifetime_price === "number");

  if (typeof pricing?.lifetime_price !== "number") {
    return null;
  }

  return pricing.lifetime_price;
}

function findPlanById(plans: PricingData["plans"], planId: string): null | PricedPlan {
  return plans.find((plan) => plan.id !== undefined && isIdsEqual(plan.id, planId)) ?? null;
}

export async function resolveCreditsPricing(): Promise<CreditsPricing> {
  const fallback = getCreditsPricingFallback();

  if (getPaymentProviderName() !== "freemius" || !isFreemiusConfigured()) {
    return fallback;
  }

  if (cachedPricing && Date.now() - cachedAt < CACHE_TTL_MS) {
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
    const topupUnitPriceUsd = extractLifetimePriceUsd(topupPlan);

    const pricing: CreditsPricing = {
      ...fallback,
      plusPriceUsd: plusPriceUsd ?? fallback.plusPriceUsd,
      topupUnitPriceUsd: topupUnitPriceUsd ?? fallback.topupUnitPriceUsd,
    };

    cachedPricing = pricing;
    cachedAt = Date.now();

    return pricing;
  } catch (error) {
    console.warn("[freemius-pricing] failed to fetch plan prices, using fallback", error);

    return fallback;
  }
}
