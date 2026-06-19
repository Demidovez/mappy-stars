/**
 * Single source of truth for credit costs and plan/top-up pricing.
 * Reused by the backend (export debit, purchase fulfillment) and surfaced to the
 * client via GET /billing/me so the UI never hardcodes amounts or prices.
 */

/** Credits consumed by a single poster export (download). */
export const EXPORT_CREDIT_COST = 200;

/** Credits granted to a new Free user on signup. */
export const FREE_SIGNUP_CREDITS = 500;

/** Credits granted by a one-time Plus purchase. */
export const PLUS_PLAN_CREDITS = 5000;

/** Plus plan price in whole US dollars (fallback when Freemius is unavailable). */
export const PLUS_PLAN_PRICE_USD = 14;

/** Credits granted per top-up unit. */
export const TOPUP_CREDITS_PER_UNIT = 2000;

/** Price of a single top-up unit in whole US dollars. */
export const TOPUP_UNIT_PRICE_USD = 4;

/** Maximum top-up packs per checkout (UI and Freemius webhook). */
export const MAX_TOPUP_QUANTITY = 100;

export interface CreditsPricing {
  exportCost: number;
  freeSignupCredits: number;
  plusCredits: number;
  plusPriceUsd: number;
  topupCredits: number;
  topupUnitPriceUsd: number;
}

export function getCreditsPricingFallback(): CreditsPricing {
  return {
    exportCost: EXPORT_CREDIT_COST,
    freeSignupCredits: FREE_SIGNUP_CREDITS,
    plusCredits: PLUS_PLAN_CREDITS,
    plusPriceUsd: PLUS_PLAN_PRICE_USD,
    topupCredits: TOPUP_CREDITS_PER_UNIT,
    topupUnitPriceUsd: TOPUP_UNIT_PRICE_USD,
  };
}

/** @deprecated Use {@link resolveCreditsPricing} for live Freemius prices. */
export function getCreditsPricing(): CreditsPricing {
  return getCreditsPricingFallback();
}
