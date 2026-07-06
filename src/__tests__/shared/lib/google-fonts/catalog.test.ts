import { describe, expect, it } from "vitest";

import { filterGoogleFontFamilies, GOOGLE_FONT_FAMILIES } from "@/shared/lib/google-fonts/catalog";

describe("google-font catalog", () => {
  it("ships a non-empty bundled font list", () => {
    expect(GOOGLE_FONT_FAMILIES.length).toBeGreaterThan(1000);
    expect(GOOGLE_FONT_FAMILIES).toContain("Inter");
    expect(GOOGLE_FONT_FAMILIES).toContain("Roboto");
  });

  it("filters families by case-insensitive substring", () => {
    expect(filterGoogleFontFamilies(GOOGLE_FONT_FAMILIES, "inter")).toEqual(
      expect.arrayContaining(["Inter", "Inter Tight"]),
    );
    expect(filterGoogleFontFamilies(GOOGLE_FONT_FAMILIES, "zzz-no-match")).toEqual([]);
    expect(filterGoogleFontFamilies(GOOGLE_FONT_FAMILIES, "")).toHaveLength(GOOGLE_FONT_FAMILIES.length);
  });
});
