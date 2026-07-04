import { beforeEach, describe, expect, it, vi } from "vitest";

import { fulfillPurchaseFromWebhook } from "@/server/modules/billing/billing-service";

const mocks = vi.hoisted(() => ({
  findPaymentByProviderRef: vi.fn(),
  insertPaymentClaim: vi.fn(),
  updatePaymentStatus: vi.fn(),
  grantCredits: vi.fn(),
  getBalance: vi.fn(),
  findById: vi.fn(),
}));

vi.mock("@/server/db/repositories/billing", () => ({
  findPaymentByProviderRef: mocks.findPaymentByProviderRef,
  insertPaymentClaim: mocks.insertPaymentClaim,
  insertPayment: vi.fn(),
  updatePaymentStatus: mocks.updatePaymentStatus,
  endActiveSubscriptions: vi.fn(),
  insertSubscription: vi.fn(),
  hasCompletedPaymentOfKind: vi.fn(),
}));

vi.mock("@/server/modules/credits/credits-service", () => ({
  grantCredits: mocks.grantCredits,
  getBalance: mocks.getBalance,
  debitCreditsUpTo: vi.fn(),
}));

vi.mock("@/server/modules/users/users-service", () => ({
  findById: mocks.findById,
  updateSubscriptionTier: vi.fn(),
}));

const CREDITS = 2000;

// fulfillPurchaseFromWebhook(userId, kind, quantity, providerRef, amountUsdCents, offerCode, credits)
function fulfill(userId = "u1") {
  return fulfillPurchaseFromWebhook(userId, "credits_topup", 1, "sale_1", 400, null, CREDITS);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findById.mockResolvedValue({ subscriptionTier: "PLUS" });
  mocks.grantCredits.mockResolvedValue(CREDITS);
  mocks.getBalance.mockResolvedValue(CREDITS);
  mocks.updatePaymentStatus.mockResolvedValue({});
});

describe("fulfillPurchaseFromWebhook idempotency", () => {
  it("claims the payment row before granting, then completes it", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue(null);
    mocks.insertPaymentClaim.mockResolvedValue({ id: "p1", userId: "u1", creditsGranted: CREDITS, status: "pending" });

    const result = await fulfill();

    // Claim happens with a pending status and the resolved credit amount...
    expect(mocks.insertPaymentClaim).toHaveBeenCalledWith(
      expect.objectContaining({ providerRef: "sale_1", status: "pending", creditsGranted: CREDITS }),
    );
    // ...then exactly one grant, then the row is marked completed.
    expect(mocks.grantCredits).toHaveBeenCalledTimes(1);
    expect(mocks.updatePaymentStatus).toHaveBeenCalledWith("p1", "completed");
    expect(result.creditsGranted).toBe(CREDITS);
  });

  it("does not re-grant when a completed payment already exists (duplicate delivery)", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({ userId: "u1", creditsGranted: CREDITS, status: "completed" });

    const result = await fulfill();

    expect(mocks.insertPaymentClaim).not.toHaveBeenCalled();
    expect(mocks.grantCredits).not.toHaveBeenCalled();
    expect(result.creditsGranted).toBe(CREDITS);
  });

  it("does not grant when it loses the claim to a concurrent instance", async () => {
    mocks.findPaymentByProviderRef
      .mockResolvedValueOnce(null) // initial lookup: nothing yet
      .mockResolvedValueOnce({ userId: "u1", creditsGranted: CREDITS, status: "pending" }); // winner's row
    mocks.insertPaymentClaim.mockResolvedValue(null); // unique index rejected our insert

    const result = await fulfill();

    expect(mocks.grantCredits).not.toHaveBeenCalled();
    expect(result.creditsGranted).toBe(CREDITS);
  });

  it("resumes a leftover pending claim (crash before grant) without a second claim", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({
      id: "p1",
      userId: "u1",
      creditsGranted: CREDITS,
      status: "pending",
    });

    await fulfill();

    expect(mocks.insertPaymentClaim).not.toHaveBeenCalled();
    expect(mocks.grantCredits).toHaveBeenCalledTimes(1);
    expect(mocks.updatePaymentStatus).toHaveBeenCalledWith("p1", "completed");
  });

  it("rejects a purchase that belongs to a different user", async () => {
    mocks.findPaymentByProviderRef.mockResolvedValue({
      userId: "someone-else",
      creditsGranted: CREDITS,
      status: "completed",
    });

    await expect(fulfill("u1")).rejects.toThrow();
    expect(mocks.grantCredits).not.toHaveBeenCalled();
  });
});
