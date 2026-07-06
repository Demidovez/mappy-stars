import { describe, expect, it } from "vitest";

import {
  buildGoogleFontsProxyUpstreamQuery,
  normalizeGoogleFontFamilyParam,
} from "@/shared/lib/google-fonts/proxy-query";

describe("normalizeGoogleFontFamilyParam", () => {
  it("accepts single-word families", () => {
    expect(normalizeGoogleFontFamilyParam("Roboto")).toBe("Roboto");
  });

  it("accepts families with spaces after query-string plus decoding", () => {
    expect(normalizeGoogleFontFamilyParam("Open Sans")).toBe("Open Sans");
    expect(normalizeGoogleFontFamilyParam("Average Sans")).toBe("Average Sans");
  });

  it("rejects empty or unsupported characters", () => {
    expect(normalizeGoogleFontFamilyParam("")).toBeNull();
    expect(normalizeGoogleFontFamilyParam("Bad<script>")).toBeNull();
  });
});

describe("buildGoogleFontsProxyUpstreamQuery", () => {
  it("re-encodes spaced families for the Google Fonts API", () => {
    const query = buildGoogleFontsProxyUpstreamQuery(
      new URLSearchParams("family=Open+Sans&text=Open%20Sans&display=swap"),
    );

    expect(query).toBe("family=Open+Sans&text=Open+Sans&display=swap");
  });

  it("keeps weight axes in the family parameter", () => {
    const query = buildGoogleFontsProxyUpstreamQuery(new URLSearchParams("family=Inter:wght@600&display=swap"));

    expect(query).toBe("family=Inter%3Awght%40600&display=swap");
  });

  it("supports multiple family parameters in one request", () => {
    const query = buildGoogleFontsProxyUpstreamQuery(
      new URLSearchParams("family=Roboto&family=Open+Sans&text=RobotoOpen%20Sans&display=swap"),
    );

    expect(query).toBe("family=Roboto&family=Open+Sans&text=RobotoOpen+Sans&display=swap");
  });
});
