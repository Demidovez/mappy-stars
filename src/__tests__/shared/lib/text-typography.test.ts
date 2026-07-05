import { describe, expect, it } from "vitest";

import {
  clampLineHeightPercent,
  DEFAULT_TEXT_LINE_HEIGHT,
  lineHeightMultiplierFromPercent,
  lineHeightPercentFromMultiplier,
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  textLineHeightPx,
} from "@/shared/lib/text-typography";

describe("text-typography", () => {
  it("falls back to defaults for missing or invalid values", () => {
    expect(resolveTextLetterSpacingPx(undefined)).toBe(0);
    expect(resolveTextLetterSpacingPx(Number.NaN)).toBe(0);
    expect(resolveTextLineHeight(undefined)).toBe(DEFAULT_TEXT_LINE_HEIGHT);
    expect(resolveTextLineHeight(0)).toBe(DEFAULT_TEXT_LINE_HEIGHT);
  });

  it("converts line-height between multiplier and percent", () => {
    expect(lineHeightPercentFromMultiplier(0.9)).toBe(90);
    expect(lineHeightPercentFromMultiplier(1.2)).toBe(120);
    expect(lineHeightMultiplierFromPercent(90)).toBe(0.9);
    expect(lineHeightMultiplierFromPercent(120)).toBe(1.2);
    expect(clampLineHeightPercent(10)).toBe(50);
    expect(clampLineHeightPercent(900)).toBe(500);
  });

  it("computes poster line step from font size and multiplier", () => {
    expect(textLineHeightPx(32, 1.5)).toBe(48);
    expect(textLineHeightPx(32, undefined)).toBe(32 * DEFAULT_TEXT_LINE_HEIGHT);
  });
});
