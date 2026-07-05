import { describe, expect, it } from "vitest";

import {
  DEFAULT_TEXT_FONT_WEIGHT,
  FONT_WEIGHT_OPTIONS,
  fontWeightOptionLabel,
  normalizeTextFontWeight,
} from "@/shared/lib/font-weight";

describe("font-weight", () => {
  it("normalizes missing and off-step values to allowed weights", () => {
    expect(normalizeTextFontWeight(undefined)).toBe(DEFAULT_TEXT_FONT_WEIGHT);
    expect(normalizeTextFontWeight(Number.NaN)).toBe(DEFAULT_TEXT_FONT_WEIGHT);
    expect(normalizeTextFontWeight(450)).toBe(500);
    expect(normalizeTextFontWeight(949)).toBe(900);
    expect(normalizeTextFontWeight(50)).toBe(100);
  });

  it("maps weights to display labels", () => {
    expect(fontWeightOptionLabel(400)).toBe("400 Regular");
    expect(fontWeightOptionLabel(700)).toBe("700 Bold");
    expect(FONT_WEIGHT_OPTIONS).toHaveLength(9);
  });
});
