/**
 * Pluggable payment layer. Today the only implementation is `mock`, which
 * "completes" instantly and for free (no real charge) — the product is grant-on-
 * intent while we select a Merchant-of-Record provider. A real MoR provider will
 * return `{ status: "redirect", redirectUrl }` and fulfillment will move to its
 * webhook; the billing service is already shaped for that branch.
 */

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
  // Only the mock provider exists today; future MoR providers branch here.
  return mockProvider;
}
