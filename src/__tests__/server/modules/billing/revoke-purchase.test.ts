import { beforeEach, describe, expect, it, vi } from "vitest";

import { revokePurchaseFromWebhook } from "@/server/modules/billing/billing-service";
import { SubscriptionTier } from "@/server/modules/common/enums";

const mocks = vi.hoisted(() => ({
  findPaymentByProviderRef: vi.fn(),
  updatePaymentStatus: vi.fn(),
  hasCompletedPaymentOfKind: vi.fn(),
  endActiveSubscriptions: vi.fn(),
  debitCreditsUpTo: vi.fn(),
  updateSubscriptionTier: vi.fn(),
}));

vi.mock("@/server/lib/keyed-lock", () => ({
  withKeyedLock: (_key: string, fn: () => Promise<unknown>) => fn(),
}));

vi.mock("@/server/db/repositories/billing", () => ({
  findPaymentByProviderRef: mocks.findPaymentByProviderRef,
  updatePaymentStatus: mocks.updatePaymentStatus,
  hasCompletedPaymentOfKind: mocks.hasCompletedPaymentOfKind,
  endActiveSubscriptions: mocks.endActiveSubscriptions,
  insertPaymentClaim: vi.fn(),
  insertPayment: vi.fn(),
  insertSubscription: vi.fn(),
}));

vi.mock("@/server/modules/credits/credits-service", () => ({
  debitCreditsUpTo: mocks.debitCreditsUpTo,
  grantCredits: vi.fn(),
  getBalance: vi.fn(),
}));

vi.mock("@/server/modules/users/users-service", () => ({
  updateSubscriptionTier: mocks.updateSubscriptionTier,
  findById: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updatePaymentStatus.mockResolvedValue({});
  mocks.debitCreditsUpTo.mockResolvedValue({ debited: 2000, deficit: 0, balanceAfter: 0 });
});

describe("revokePurchaseFromWebhook", () => {
  it("is a no-op when the sale is unknown", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue(null);

    await revokePurchaseFromWebhook("sale_x");

    expect(mocks.updatePaymentStatus).not.toHaveBeenCalled();
    expect(mocks.debitCreditsUpTo).not.toHaveBeenCalled();
  });

  it("is a no-op when the payment was already refunded (duplicate delivery)", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({ id: "p1", status: "refunded", kind: "plus_plan" });

    await revokePurchaseFromWebhook("sale_1");

    expect(mocks.updatePaymentStatus).not.toHaveBeenCalled();
    expect(mocks.debitCreditsUpTo).not.toHaveBeenCalled();
  });

  it("marks refunded first, then claws back credits — and leaves the tier alone for a top-up", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({
      id: "p1",
      userId: "u1",
      status: "completed",
      kind: "credits_topup",
      creditsGranted: 2000,
    });

    await revokePurchaseFromWebhook("sale_1");

    expect(mocks.updatePaymentStatus).toHaveBeenCalledWith("p1", "refunded");
    expect(mocks.debitCreditsUpTo).toHaveBeenCalledWith("u1", 2000, "purchase_refund", {
      saleId: "sale_1",
      kind: "credits_topup",
    });
    expect(mocks.updateSubscriptionTier).not.toHaveBeenCalled();
    expect(mocks.endActiveSubscriptions).not.toHaveBeenCalled();
  });

  it("downgrades a refunded Plus buyer to Free when no other Plus purchase is active", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({
      id: "p1",
      userId: "u1",
      status: "completed",
      kind: "plus_plan",
      creditsGranted: 5000,
    });
    mocks.hasCompletedPaymentOfKind.mockResolvedValue(false);

    await revokePurchaseFromWebhook("sale_1");

    expect(mocks.debitCreditsUpTo).toHaveBeenCalled();
    expect(mocks.updateSubscriptionTier).toHaveBeenCalledWith("u1", SubscriptionTier.Free);
    expect(mocks.endActiveSubscriptions).toHaveBeenCalledWith("u1");
  });

  it("keeps Plus when another Plus purchase is still active", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({
      id: "p1",
      userId: "u1",
      status: "completed",
      kind: "plus_plan",
      creditsGranted: 5000,
    });
    mocks.hasCompletedPaymentOfKind.mockResolvedValue(true);

    await revokePurchaseFromWebhook("sale_1");

    expect(mocks.updateSubscriptionTier).not.toHaveBeenCalled();
    expect(mocks.endActiveSubscriptions).not.toHaveBeenCalled();
  });
});
