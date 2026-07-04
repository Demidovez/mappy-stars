import { describe, expect, it } from "vitest";

import {
  expandHexDigits,
  formatHexColor,
  hexColorsEqual,
  isPosterBackgroundSimilarToEditorSelectionAccent,
  normalizeColorString,
  parseHexColor,
} from "@/shared/lib/color";

const INVALID_COLOR = "not-a-color";

describe("parseHexColor", () => {
  it("returns null for non-string input", () => {
    expect(parseHexColor(undefined as unknown as string)).toBeNull();
    expect(parseHexColor(null as unknown as string)).toBeNull();
    expect(parseHexColor(123 as unknown as string)).toBeNull();
  });

  it("parses 3-digit hex without #", () => {
    const result = parseHexColor("f00");

    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it("parses 3-digit hex with #", () => {
    const result = parseHexColor("#f00");

    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it("parses 6-digit hex without #", () => {
    const result = parseHexColor("ff0000");

    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it("parses 6-digit hex with #", () => {
    const result = parseHexColor("#ff0000");

    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it("parses 8-digit hex with alpha", () => {
    const result = parseHexColor("#ff000080");

    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 128 / 255 });
  });

  it("returns null for invalid hex", () => {
    expect(parseHexColor("#xyz123")).toBeNull();
    expect(parseHexColor(INVALID_COLOR)).toBeNull();
    expect(parseHexColor("")).toBeNull();
  });

  it("is case-insensitive", () => {
    const upper = parseHexColor("#FF00FF");
    const lower = parseHexColor("#ff00ff");

    expect(upper).toEqual(lower);
  });
});

describe("expandHexDigits", () => {
  it("expands 3-digit shorthand to 6 digits", () => {
    expect(expandHexDigits("f0a")).toBe("FF00AA");
    expect(expandHexDigits("FFF")).toBe("FFFFFF");
  });

  it("passes through 6-digit hex", () => {
    expect(expandHexDigits("ff00aa")).toBe("FF00AA");
  });

  it("returns null for invalid lengths", () => {
    expect(expandHexDigits("ff")).toBeNull();
    expect(expandHexDigits("ffff")).toBeNull();
    expect(expandHexDigits("")).toBeNull();
  });
});

describe("formatHexColor", () => {
  it("formats opaque color without alpha", () => {
    expect(formatHexColor(255, 0, 0, 1)).toBe("#ff0000");
  });

  it("formats color with alpha < 1", () => {
    expect(formatHexColor(255, 0, 0, 0.5)).toBe("#ff000080");
  });

  it("clamps values out of range", () => {
    expect(formatHexColor(-1, 300, 0, 1.5)).toBe("#00ff00");
  });

  it("pads single-digit hex components", () => {
    expect(formatHexColor(0, 0, 0, 1)).toBe("#000000");
  });
});

describe("hexColorsEqual", () => {
  it("treats case and missing # as equal", () => {
    expect(hexColorsEqual("#0F172A", "0f172a")).toBe(true);
    expect(hexColorsEqual("#ff0000", "#FF0000")).toBe(true);
  });

  it("treats opaque 6-digit and 8-digit forms as equal", () => {
    expect(hexColorsEqual("#ff0000", "#ff0000ff")).toBe(true);
  });

  it("returns false for different colors", () => {
    expect(hexColorsEqual("#0F172A", "#0F172B")).toBe(false);
  });

  it("falls back to string equality for non-hex values", () => {
    expect(hexColorsEqual(INVALID_COLOR, INVALID_COLOR)).toBe(true);
    expect(hexColorsEqual(INVALID_COLOR, "other")).toBe(false);
  });
});

describe("normalizeColorString", () => {
  it("normalizes valid hex with fallback", () => {
    expect(normalizeColorString("f00", "#000000")).toBe("#ff0000");
  });

  it("returns fallback for invalid input", () => {
    expect(normalizeColorString("invalid", "#000000")).toBe("#000000");
  });
});

describe("isPosterBackgroundSimilarToEditorSelectionAccent", () => {
  it("returns true for colors close to editor blue (#2198ed)", () => {
    expect(isPosterBackgroundSimilarToEditorSelectionAccent("#2198ed")).toBe(true);
    expect(isPosterBackgroundSimilarToEditorSelectionAccent("#1a7fc4")).toBe(true);
  });

  it("returns false for unrelated colors", () => {
    expect(isPosterBackgroundSimilarToEditorSelectionAccent("#ff0000")).toBe(false);
    expect(isPosterBackgroundSimilarToEditorSelectionAccent("#000000")).toBe(false);
  });

  it("returns false for invalid input", () => {
    expect(isPosterBackgroundSimilarToEditorSelectionAccent(INVALID_COLOR)).toBe(false);
  });
});
