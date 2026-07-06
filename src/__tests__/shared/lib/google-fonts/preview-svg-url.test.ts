import { describe, expect, it } from "vitest";

import { googleFontFamilySlug } from "@/shared/lib/google-fonts/encode-family";
import { googleFontPreviewSvgUrl } from "@/shared/lib/google-fonts/preview-svg-url";

describe("preview-svg-url", () => {
  it("builds stable public SVG paths from family names", () => {
    expect(googleFontFamilySlug("Open Sans")).toBe("open-sans");
    expect(googleFontPreviewSvgUrl("Open Sans")).toBe("/google-font-previews/open-sans.svg");
    expect(googleFontPreviewSvgUrl("Ballet")).toBe("/google-font-previews/ballet.svg");
  });
});
