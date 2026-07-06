import { describe, expect, it } from "vitest";

import {
  encodeGoogleFontFamilyParam,
  encodeGoogleFontTextParam,
  googleFontLinkId,
} from "@/shared/lib/google-fonts/encode-family";

describe("encode-family", () => {
  it("encodes family names for Google Fonts CSS URLs", () => {
    expect(encodeGoogleFontFamilyParam("Inter")).toBe("Inter");
    expect(encodeGoogleFontFamilyParam("Open Sans")).toBe("Open+Sans");
    expect(encodeGoogleFontFamilyParam("  Abril Fatface  ")).toBe("Abril+Fatface");
  });

  it("encodes preview text params", () => {
    expect(encodeGoogleFontTextParam("Open Sans")).toBe("Open%20Sans");
  });

  it("builds stable link ids", () => {
    expect(googleFontLinkId("Open Sans", "preview")).toBe("google-font-preview-open-sans-all");
    expect(googleFontLinkId("Open Sans", "render", 700)).toBe("google-font-render-open-sans-700");
  });
});
