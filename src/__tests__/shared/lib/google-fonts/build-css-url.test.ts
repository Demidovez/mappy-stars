import { describe, expect, it } from "vitest";

import {
  buildGoogleFontPreviewCssUrl,
  buildGoogleFontPreviewStylesheetHref,
  buildGoogleFontRenderCssUrl,
  buildGoogleFontRenderStylesheetHref,
} from "@/shared/lib/google-fonts/build-css-url";

describe("build-css-url", () => {
  it("builds preview URLs with minimal text subset", () => {
    expect(buildGoogleFontPreviewCssUrl("Roboto")).toBe(
      "https://fonts.googleapis.com/css2?family=Roboto&text=Roboto&display=swap",
    );
    expect(buildGoogleFontPreviewCssUrl("Open Sans")).toBe(
      "https://fonts.googleapis.com/css2?family=Open+Sans&text=Open%20Sans&display=swap",
    );
  });

  it("builds render URLs with optional weight", () => {
    expect(buildGoogleFontRenderCssUrl("Inter")).toBe("https://fonts.googleapis.com/css2?family=Inter&display=swap");
    expect(buildGoogleFontRenderCssUrl("Inter", 600)).toBe(
      "https://fonts.googleapis.com/css2?family=Inter:wght@600&display=swap",
    );
  });

  it("builds same-origin stylesheet hrefs for the browser font loader", () => {
    expect(buildGoogleFontPreviewStylesheetHref("Roboto")).toBe(
      "/api/google-fonts/css?family=Roboto&text=Roboto&display=swap",
    );
    expect(buildGoogleFontPreviewStylesheetHref("Open Sans")).toBe(
      "/api/google-fonts/css?family=Open+Sans&text=Open%20Sans&display=swap",
    );
    expect(buildGoogleFontPreviewStylesheetHref("Buda")).toBe(
      "/api/google-fonts/css?family=Buda:wght@300&text=Buda&display=swap",
    );
    expect(buildGoogleFontRenderStylesheetHref("Inter", 600)).toBe(
      "/api/google-fonts/css?family=Inter:wght@600&display=swap",
    );
  });
});
