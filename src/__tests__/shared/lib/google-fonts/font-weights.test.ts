import { describe, expect, it } from "vitest";

import {
  getGoogleFontSupportedWeights,
  getGoogleFontWeightOptions,
  snapGoogleFontWeight,
} from "@/shared/lib/google-fonts/font-weights";

describe("google-font font-weights", () => {
  it("returns static weights for single-weight families", () => {
    expect(getGoogleFontSupportedWeights("Copse")).toEqual([400]);
    expect(getGoogleFontWeightOptions("Copse").map((option) => option.value)).toEqual([400]);
  });

  it("returns the full axis range for variable families", () => {
    expect(getGoogleFontSupportedWeights("Inter")).toEqual([100, 200, 300, 400, 500, 600, 700, 800, 900]);
  });

  it("snaps unsupported weights to the nearest available value", () => {
    expect(snapGoogleFontWeight("Copse", 200)).toBe(400);
    expect(snapGoogleFontWeight("Copse", 900)).toBe(400);
    expect(snapGoogleFontWeight("Inter", 250)).toBe(300);
    expect(snapGoogleFontWeight("Inter", 450)).toBe(500);
  });

  it("keeps supported weights unchanged", () => {
    expect(snapGoogleFontWeight("Inter", 600)).toBe(600);
    expect(snapGoogleFontWeight("Copse", 400)).toBe(400);
  });
});
