import { beforeEach, describe, expect, it, vi } from "vitest";

import { BadRequestError, ForbiddenError } from "@/server/http/errors";
import { fulfillFreemiusLicense } from "@/server/modules/billing/freemius-fulfillment";

const mocks = vi.hoisted(() => ({
  retrievePurchase: vi.fn(),
  getFreemiusConfig: vi.fn(),
  findByEmail: vi.fn(),
  findById: vi.fn(),
  fulfillPurchaseFromWebhook: vi.fn(),
  resolveCreditsPricing: vi.fn(),
  resolveTopupCreditsFromPurchase: vi.fn(),
  resolveTopupQuantityFromPurchase: vi.fn(),
  resolveTopupPaidAmountCents: vi.fn(),
  resolvePlusCreditsFromPurchase: vi.fn(),
  resolvePlusPaidAmountCents: vi.fn(),
}));

vi.mock("@/server/config/freemius", () => ({
  getFreemiusConfig: mocks.getFreemiusConfig,
}));

vi.mock("@/server/lib/freemius", () => ({
  getFreemius: () => ({ purchase: { retrievePurchase: mocks.retrievePurchase } }),
}));

vi.mock("@/server/modules/users/users-service", () => ({
  findByEmail: mocks.findByEmail,
  findById: mocks.findById,
}));

vi.mock("@/server/modules/billing/billing-service", () => ({
  fulfillPurchaseFromWebhook: mocks.fulfillPurchaseFromWebhook,
}));

vi.mock("@/server/modules/billing/freemius-pricing", () => ({
  resolveCreditsPricing: mocks.resolveCreditsPricing,
  resolveTopupCreditsFromPurchase: mocks.resolveTopupCreditsFromPurchase,
  resolveTopupQuantityFromPurchase: mocks.resolveTopupQuantityFromPurchase,
  resolveTopupPaidAmountCents: mocks.resolveTopupPaidAmountCents,
  resolvePlusCreditsFromPurchase: mocks.resolvePlusCreditsFromPurchase,
  resolvePlusPaidAmountCents: mocks.resolvePlusPaidAmountCents,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getFreemiusConfig.mockReturnValue({ plusPlanId: "plus-plan", topupPlanId: "topup-plan" });
  mocks.resolveCreditsPricing.mockResolvedValue(undefined);
});

describe("fulfillFreemiusLicense", () => {
  it("throws when the purchase cannot be retrieved", async () => {
    mocks.retrievePurchase.mockResolvedValue(null);

    await expect(fulfillFreemiusLicense("lic1")).rejects.toBeInstanceOf(BadRequestError);
    expect(mocks.fulfillPurchaseFromWebhook).not.toHaveBeenCalled();
  });

  it("throws for an unrecognized plan", async () => {
    mocks.retrievePurchase.mockResolvedValue({ planId: "mystery-plan", email: "a@b.com" });

    await expect(fulfillFreemiusLicense("lic1")).rejects.toBeInstanceOf(BadRequestError);
    expect(mocks.fulfillPurchaseFromWebhook).not.toHaveBeenCalled();
  });

  it("throws when no local user matches the purchase email", async () => {
    mocks.retrievePurchase.mockResolvedValue({ planId: "topup-plan", email: "a@b.com" });
    mocks.resolveTopupCreditsFromPurchase.mockReturnValue(2000);
    mocks.resolveTopupQuantityFromPurchase.mockReturnValue(1);
    mocks.resolveTopupPaidAmountCents.mockResolvedValue(400);
    mocks.findByEmail.mockResolvedValue(null);

    await expect(fulfillFreemiusLicense("lic1")).rejects.toBeInstanceOf(BadRequestError);
    expect(mocks.fulfillPurchaseFromWebhook).not.toHaveBeenCalled();
  });

  it("rejects a sale claimed by the wrong signed-in user", async () => {
    mocks.retrievePurchase.mockResolvedValue({ planId: "topup-plan", email: "a@b.com" });
    mocks.resolveTopupCreditsFromPurchase.mockReturnValue(2000);
    mocks.resolveTopupQuantityFromPurchase.mockReturnValue(1);
    mocks.resolveTopupPaidAmountCents.mockResolvedValue(400);
    mocks.findByEmail.mockResolvedValue({ id: "real-owner", subscriptionTier: "FREE" });

    await expect(fulfillFreemiusLicense("lic1", { userId: "someone-else" })).rejects.toBeInstanceOf(ForbiddenError);
    expect(mocks.fulfillPurchaseFromWebhook).not.toHaveBeenCalled();
  });

  it("fulfills a top-up purchase and reports the granted credits and tier", async () => {
    mocks.retrievePurchase.mockResolvedValue({ planId: "topup-plan", email: "a@b.com" });
    mocks.resolveTopupCreditsFromPurchase.mockReturnValue(2000);
    mocks.resolveTopupQuantityFromPurchase.mockReturnValue(2);
    mocks.resolveTopupPaidAmountCents.mockResolvedValue(800);
    mocks.findByEmail.mockResolvedValue({ id: "u1", subscriptionTier: "PLUS" });
    mocks.fulfillPurchaseFromWebhook.mockResolvedValue({ creditsGranted: 2000, newBalance: 4200 });
    mocks.findById.mockResolvedValue({ id: "u1", subscriptionTier: "PLUS" });

    const result = await fulfillFreemiusLicense("lic1", { userId: "u1" });

    expect(mocks.fulfillPurchaseFromWebhook).toHaveBeenCalledWith(
      "u1",
      "credits_topup",
      2,
      "lic1",
      800,
      undefined,
      2000,
    );
    expect(result).toEqual({ creditsGranted: 2000, credits: 4200, currentTier: "PLUS" });
  });

  it("fulfills a Plus purchase via the plus pricing path", async () => {
    mocks.retrievePurchase.mockResolvedValue({ planId: "plus-plan", email: "a@b.com" });
    mocks.resolvePlusCreditsFromPurchase.mockReturnValue(5000);
    mocks.resolvePlusPaidAmountCents.mockResolvedValue(1400);
    mocks.findByEmail.mockResolvedValue({ id: "u1", subscriptionTier: "FREE" });
    mocks.fulfillPurchaseFromWebhook.mockResolvedValue({ creditsGranted: 5000, newBalance: 5000 });
    mocks.findById.mockResolvedValue({ id: "u1", subscriptionTier: "PLUS" });

    const result = await fulfillFreemiusLicense("lic1");

    expect(mocks.resolveTopupCreditsFromPurchase).not.toHaveBeenCalled();
    expect(mocks.fulfillPurchaseFromWebhook).toHaveBeenCalledWith("u1", "plus_plan", 1, "lic1", 1400, undefined, 5000);
    expect(result).toEqual({ creditsGranted: 5000, credits: 5000, currentTier: "PLUS" });
  });
});
