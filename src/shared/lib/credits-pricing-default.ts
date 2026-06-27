import type { CreditsPricing } from "@/shared/api";

/** Default credits debited per poster export when CREDITS_EXPORT_COST is unset. */
export const DEFAULT_EXPORT_CREDIT_COST = 100;

/** Client-safe fallback pricing (mirrors server credits-config). Used before Freemius API responds. */
export const DEFAULT_CREDITS_PRICING: CreditsPricing = {
  exportCost: DEFAULT_EXPORT_CREDIT_COST,
  freeSignupCredits: 500,
  plusCredits: 5000,
  plusPriceUsd: 14,
  topupCredits: 2000,
  topupOptions: [{ credits: 2000, priceUsd: 4, pricingId: "" }],
  topupUnitPriceUsd: 4,
};
