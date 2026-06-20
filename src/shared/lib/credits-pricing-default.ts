import type { CreditsPricing } from "@/shared/api";

/** Client-safe fallback pricing (mirrors server credits-config). Used before Freemius API responds. */
export const DEFAULT_CREDITS_PRICING: CreditsPricing = {
  exportCost: 200,
  freeSignupCredits: 500,
  plusCredits: 5000,
  plusPriceUsd: 14,
  topupCredits: 2000,
  topupOptions: [{ credits: 2000, priceUsd: 4, pricingId: "" }],
  topupUnitPriceUsd: 4,
};
