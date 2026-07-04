import { EXPORT_BASE_CREDIT_COST } from "@/shared/lib/export-credit-pricing";

import type { CreditsPricing } from "@/shared/api";

export function formatUsdPrice(amountUsd: number): string {
  const hasFraction = !Number.isInteger(amountUsd);

  return `$${amountUsd.toLocaleString("en-US", {
    maximumFractionDigits: hasFraction ? 2 : 0,
    minimumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}

export function formatCreditsCount(value: number): string {
  return value.toLocaleString("en-US");
}

export function applyTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((result, [key, value]) => result.replaceAll(`{{${key}}}`, value), template);
}

export function estimatePosterDownloads(credits: number, exportCost: number): number {
  if (exportCost <= 0) {
    return 0;
  }

  return Math.floor(credits / exportCost);
}

export interface ServicePricingCopy {
  freeFeat1: string;
  freeFeat2: string;
  plusFeat1: string;
  plusFeat2: string;
  plusFeat4: string;
  plusPrice: string;
}

export function buildServicePricingCopy(pricing: CreditsPricing): ServicePricingCopy {
  const freeCredits = formatCreditsCount(pricing.freeSignupCredits);
  const freeDownloads = String(estimatePosterDownloads(pricing.freeSignupCredits, EXPORT_BASE_CREDIT_COST));
  const plusCredits = formatCreditsCount(pricing.plusCredits);
  const plusDownloads = String(estimatePosterDownloads(pricing.plusCredits, EXPORT_BASE_CREDIT_COST));
  const topupPrice = formatUsdPrice(pricing.topupOptions[0]?.priceUsd ?? pricing.topupUnitPriceUsd);
  const topupCredits = formatCreditsCount(pricing.topupOptions[0]?.credits ?? pricing.topupCredits);

  return {
    freeFeat1: applyTemplate("{{credits}} credits included", { credits: freeCredits }),
    freeFeat2: applyTemplate("Up to {{downloads}} poster downloads", { downloads: freeDownloads }),
    plusFeat1: applyTemplate("{{credits}} credits included", { credits: plusCredits }),
    plusFeat2: applyTemplate("≈ {{downloads}} poster downloads", { downloads: plusDownloads }),
    plusFeat4: applyTemplate("Top up anytime — {{topupPrice}} for {{topupCredits}} credits", {
      topupPrice,
      topupCredits,
    }),
    plusPrice: formatUsdPrice(pricing.plusPriceUsd),
  };
}
