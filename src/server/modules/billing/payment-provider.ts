/**
 * Pluggable payment layer. `mock` completes instantly (local dev). `freemius` opens
 * overlay checkout; fulfillment runs in the Freemius webhook handler.
 */

import { getPaymentProviderName, isFreemiusConfigured } from "@/server/config/freemius";
import { ServiceUnavailableError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { freemiusProvider } from "./freemius-provider";

export type CheckoutKind = "credits_topup" | "plus_plan";

export interface FreemiusCheckoutOptions {
  baseUrl: string;
  link: string;
  options: Record<string, unknown>;
}

export interface CheckoutInput {
  kind: CheckoutKind;
  quantity: number;
  userId: string;
  pricingId?: string;
  topupCredits?: number;
}

export interface FreemiusClientConfig {
  productId: string;
  publicKey: string;
}

export interface CheckoutResult {
  status: "completed" | "overlay";
  checkoutOptions?: FreemiusCheckoutOptions;
  /** Public Freemius keys for overlay checkout (safe to send to the browser). */
  freemiusClient?: FreemiusClientConfig;
  /** Provider-side reference id (e.g. license id). */
  providerRef?: string;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
}

const mockProvider: PaymentProvider = {
  name: "mock",
  createCheckout() {
    return Promise.resolve({ status: "completed", providerRef: "mock" });
  },
};

export function getPaymentProvider(): PaymentProvider {
  if (getPaymentProviderName() === "freemius") {
    if (!isFreemiusConfigured()) {
      throw new ServiceUnavailableError(API_ERROR.BILLING_NOT_CONFIGURED);
    }

    return freemiusProvider;
  }

  return mockProvider;
}
