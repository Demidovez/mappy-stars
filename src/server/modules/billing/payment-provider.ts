/**
 * Pluggable payment layer. `mock` completes instantly (local dev). `gumroad` redirects
 * to Gumroad checkout; fulfillment runs in the Ping webhook handler.
 */

import { getPaymentProviderName, isGumroadConfigured } from "@/server/config/gumroad";
import { ServiceUnavailableError } from "@/server/http/errors";

import { gumroadProvider } from "./gumroad-provider";

export type CheckoutKind = "credits_topup" | "plus_plan";

export interface CheckoutInput {
  kind: CheckoutKind;
  quantity: number;
  userId: string;
}

export interface CheckoutResult {
  status: "completed" | "redirect";
  /** Provider-side reference id (e.g. session/transaction id). */
  providerRef?: string;
  /** Set when status is "redirect" — where to send the user to pay. */
  redirectUrl?: string;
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
  if (getPaymentProviderName() === "gumroad") {
    if (!isGumroadConfigured()) {
      throw new ServiceUnavailableError("Gumroad billing is not configured");
    }

    return gumroadProvider;
  }

  return mockProvider;
}
