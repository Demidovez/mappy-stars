import { describe, expect, it } from "vitest";

import { normalizeSubscriptionTier, toSubscriptionTier, userHasPlusPlan } from "@/shared/lib/billing-tier";

describe("normalizeSubscriptionTier", () => {
  it("normalizes to uppercase", () => {
    expect(normalizeSubscriptionTier("plus")).toBe("PLUS");
    expect(normalizeSubscriptionTier("Plus")).toBe("PLUS");
  });

  it("trims whitespace", () => {
    expect(normalizeSubscriptionTier("  FREE  ")).toBe("FREE");
  });

  it("defaults to FREE for undefined", () => {
    expect(normalizeSubscriptionTier(undefined)).toBe("FREE");
  });

  it("returns empty string for empty input", () => {
    expect(normalizeSubscriptionTier("")).toBe("");
  });
});

describe("userHasPlusPlan", () => {
  it("returns true for PLUS", () => {
    expect(userHasPlusPlan("PLUS")).toBe(true);
    expect(userHasPlusPlan("plus")).toBe(true);
  });

  it("returns false for FREE", () => {
    expect(userHasPlusPlan("FREE")).toBe(false);
  });

  it("returns false for undefined", () => {
    expect(userHasPlusPlan(undefined)).toBe(false);
  });
});

describe("toSubscriptionTier", () => {
  it("returns FREE for unrecognized tiers", () => {
    expect(toSubscriptionTier("FREE")).toBe("FREE");
    expect(toSubscriptionTier("unknown")).toBe("FREE");
    expect(toSubscriptionTier("")).toBe("FREE");
  });

  it("returns PLUS", () => {
    expect(toSubscriptionTier("PLUS")).toBe("PLUS");
  });

  it("maps legacy PRO to FREE", () => {
    expect(toSubscriptionTier("PRO")).toBe("FREE");
  });
});
