import { beforeEach, describe, expect, it, vi } from "vitest";

import { BadRequestError, InsufficientCreditsError, NotFoundError } from "@/server/http/errors";
import { debitCredits, debitCreditsUpTo, getBalance, grantCredits } from "@/server/modules/credits/credits-service";

const mocks = vi.hoisted(() => ({
  incrementCredits: vi.fn(),
  decrementCreditsIfEnough: vi.fn(),
  decrementCreditsClamped: vi.fn(),
  findById: vi.fn(),
  insertTx: vi.fn(),
}));

vi.mock("@/server/db/repositories/users", () => ({
  incrementCredits: mocks.incrementCredits,
  decrementCreditsIfEnough: mocks.decrementCreditsIfEnough,
  decrementCreditsClamped: mocks.decrementCreditsClamped,
  findById: mocks.findById,
}));

vi.mock("@/server/db/repositories/credit-transactions", () => ({
  insert: mocks.insertTx,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.insertTx.mockResolvedValue({});
});

describe("grantCredits", () => {
  it("increments the balance and records a positive ledger row", async () => {
    mocks.incrementCredits.mockResolvedValue(150);
    mocks.findById.mockResolvedValue({ id: "u1", credits: 150 });

    const balance = await grantCredits("u1", 50, "signup_grant", { source: "test" });

    expect(balance).toBe(150);
    expect(mocks.incrementCredits).toHaveBeenCalledWith("u1", 50);
    expect(mocks.insertTx).toHaveBeenCalledWith({
      userId: "u1",
      amount: 50,
      reason: "signup_grant",
      balanceAfter: 150,
      metadata: { source: "test" },
    });
  });

  it("rejects a non-positive amount before touching the ledger", async () => {
    await expect(grantCredits("u1", 0, "signup_grant")).rejects.toBeInstanceOf(BadRequestError);
    await expect(grantCredits("u1", -5, "signup_grant")).rejects.toBeInstanceOf(BadRequestError);
    await expect(grantCredits("u1", Number.NaN, "signup_grant")).rejects.toBeInstanceOf(BadRequestError);

    expect(mocks.incrementCredits).not.toHaveBeenCalled();
    expect(mocks.insertTx).not.toHaveBeenCalled();
  });

  it("throws when the user vanishes after the increment", async () => {
    mocks.incrementCredits.mockResolvedValue(150);
    mocks.findById.mockResolvedValue(null);

    await expect(grantCredits("u1", 50, "signup_grant")).rejects.toBeInstanceOf(NotFoundError);
    expect(mocks.insertTx).not.toHaveBeenCalled();
  });
});

describe("debitCredits", () => {
  it("debits atomically and records a negative ledger row", async () => {
    mocks.decrementCreditsIfEnough.mockResolvedValue(80);

    const balance = await debitCredits("u1", 20, "export_debit", { jobId: "j1" });

    expect(balance).toBe(80);
    expect(mocks.decrementCreditsIfEnough).toHaveBeenCalledWith("u1", 20);
    expect(mocks.insertTx).toHaveBeenCalledWith({
      userId: "u1",
      amount: -20,
      reason: "export_debit",
      balanceAfter: 80,
      metadata: { jobId: "j1" },
    });
  });

  it("throws InsufficientCreditsError and writes no ledger row when the balance is too low", async () => {
    mocks.decrementCreditsIfEnough.mockResolvedValue(null);

    await expect(debitCredits("u1", 20, "export_debit")).rejects.toBeInstanceOf(InsufficientCreditsError);
    expect(mocks.insertTx).not.toHaveBeenCalled();
  });

  it("rejects a non-positive amount before touching the ledger", async () => {
    await expect(debitCredits("u1", 0, "export_debit")).rejects.toBeInstanceOf(BadRequestError);
    expect(mocks.decrementCreditsIfEnough).not.toHaveBeenCalled();
  });
});

describe("getBalance", () => {
  it("returns the stored balance", async () => {
    mocks.findById.mockResolvedValue({ id: "u1", credits: 42 });

    await expect(getBalance("u1")).resolves.toBe(42);
  });

  it("throws when the user does not exist", async () => {
    mocks.findById.mockResolvedValue(null);

    await expect(getBalance("u1")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("debitCreditsUpTo", () => {
  it("clamps to the available balance and records the actually-debited amount with deficit metadata", async () => {
    mocks.decrementCreditsClamped.mockResolvedValue({ balanceAfter: 0, debited: 30 });

    const result = await debitCreditsUpTo("u1", 50, "purchase_refund", { saleId: "s1" });

    expect(result).toEqual({ debited: 30, deficit: 20, balanceAfter: 0 });
    expect(mocks.insertTx).toHaveBeenCalledWith({
      userId: "u1",
      amount: -30,
      reason: "purchase_refund",
      balanceAfter: 0,
      metadata: { saleId: "s1", requestedClawback: 50, clawbackDeficit: 20 },
    });
  });

  it("writes no ledger row when nothing could be debited", async () => {
    mocks.decrementCreditsClamped.mockResolvedValue({ balanceAfter: 0, debited: 0 });

    const result = await debitCreditsUpTo("u1", 50, "purchase_refund");

    expect(result).toEqual({ debited: 0, deficit: 50, balanceAfter: 0 });
    expect(mocks.insertTx).not.toHaveBeenCalled();
  });

  it("throws when the user does not exist", async () => {
    mocks.decrementCreditsClamped.mockResolvedValue(null);

    await expect(debitCreditsUpTo("u1", 50, "purchase_refund")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects a non-positive max amount", async () => {
    await expect(debitCreditsUpTo("u1", 0, "purchase_refund")).rejects.toBeInstanceOf(BadRequestError);
    expect(mocks.decrementCreditsClamped).not.toHaveBeenCalled();
  });
});
