/**
 * Single source of truth for credit costs and plan/top-up pricing.
 * Reused by the backend (export debit, purchase fulfillment) and surfaced to the
 * client via GET /billing/me so the UI never hardcodes amounts or prices.
 */

import { getEnvNumber } from "@/server/config/env";
import { DEFAULT_CREDITS_PRICING, DEFAULT_EXPORT_CREDIT_COST } from "@/shared/lib/credits-pricing-default";

/** Credits consumed by a single poster export (download). */
export const EXPORT_CREDIT_COST = getEnvNumber("CREDITS_EXPORT_COST", DEFAULT_EXPORT_CREDIT_COST);

/** Credits granted to a new Free user on signup. */
export const FREE_SIGNUP_CREDITS = DEFAULT_CREDITS_PRICING.freeSignupCredits;

/** Credits granted by a one-time Plus purchase. */
export const PLUS_PLAN_CREDITS = DEFAULT_CREDITS_PRICING.plusCredits;

/** Plus plan price in whole US dollars (fallback when Freemius is unavailable). */
export const PLUS_PLAN_PRICE_USD = DEFAULT_CREDITS_PRICING.plusPriceUsd;

/** Credits granted per top-up unit. */
export const TOPUP_CREDITS_PER_UNIT = DEFAULT_CREDITS_PRICING.topupCredits;

/** Price of a single top-up unit in whole US dollars. */
export const TOPUP_UNIT_PRICE_USD = DEFAULT_CREDITS_PRICING.topupUnitPriceUsd;

/** Maximum top-up packs per checkout (UI and Freemius webhook). */
export const MAX_TOPUP_QUANTITY = 100;

/** One Freemius pricing tier for credit top-up (source of truth when PAYMENT_PROVIDER=freemius). */
export interface TopupPricingOption {
  credits: number;
  priceUsd: number;
  pricingId: string;
}

export interface CreditsPricing {
  exportCost: number;
  freeSignupCredits: number;
  plusCredits: number;
  plusPriceUsd: number;
  topupCredits: number;
  topupOptions: TopupPricingOption[];
  topupUnitPriceUsd: number;
}

export function getCreditsPricingFallback(): CreditsPricing {
  return { ...DEFAULT_CREDITS_PRICING, exportCost: EXPORT_CREDIT_COST };
}

/** @deprecated Use {@link resolveCreditsPricing} for live Freemius prices. */
export function getCreditsPricing(): CreditsPricing {
  return getCreditsPricingFallback();
}
