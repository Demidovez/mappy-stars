import { EXPORT_BASE_CREDIT_COST } from "@/shared/lib/export-credit-pricing";

import type { CreditsPricing } from "@/shared/api";
import type { Locale } from "@/shared/lib/i18n/dictionaries";

export function formatUsdPrice(amountUsd: number): string {
  const hasFraction = !Number.isInteger(amountUsd);

  return `$${amountUsd.toLocaleString("en-US", {
    maximumFractionDigits: hasFraction ? 2 : 0,
    minimumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}

export function formatCreditsCount(value: number, locale: Locale): string {
  return value.toLocaleString(locale === "ru" ? "ru-RU" : "en-US");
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

export function buildServicePricingCopy(
  pricing: CreditsPricing,
  locale: Locale,
  t: (key: string) => string,
): ServicePricingCopy {
  const freeCredits = formatCreditsCount(pricing.freeSignupCredits, locale);
  const freeDownloads = String(estimatePosterDownloads(pricing.freeSignupCredits, EXPORT_BASE_CREDIT_COST));
  const plusCredits = formatCreditsCount(pricing.plusCredits, locale);
  const plusDownloads = String(estimatePosterDownloads(pricing.plusCredits, EXPORT_BASE_CREDIT_COST));
  const topupPrice = formatUsdPrice(pricing.topupOptions[0]?.priceUsd ?? pricing.topupUnitPriceUsd);
  const topupCredits = formatCreditsCount(pricing.topupOptions[0]?.credits ?? pricing.topupCredits, locale);

  return {
    freeFeat1: applyTemplate(t("homeSvcFreeFeat1"), { credits: freeCredits }),
    freeFeat2: applyTemplate(t("homeSvcFreeFeat2"), { downloads: freeDownloads }),
    plusFeat1: applyTemplate(t("homeSvcPlusFeat1"), { credits: plusCredits }),
    plusFeat2: applyTemplate(t("homeSvcPlusFeat2"), { downloads: plusDownloads }),
    plusFeat4: applyTemplate(t("homeSvcPlusFeat4"), { topupPrice, topupCredits }),
    plusPrice: formatUsdPrice(pricing.plusPriceUsd),
  };
}
