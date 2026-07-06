// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";

import { buildGoogleFontPreviewStylesheetHref } from "@/shared/lib/google-fonts/build-css-url";
import { googleFontLinkId } from "@/shared/lib/google-fonts/encode-family";
import { loadGoogleFontPreview, resetGoogleFontStylesheetsForTests } from "@/shared/lib/google-fonts/load-google-font";

describe("load-google-font", () => {
  afterEach(() => {
    document.head.querySelectorAll("link[id^='google-font-']").forEach((node) => node.remove());
    resetGoogleFontStylesheetsForTests();
  });

  it("injects a stylesheet link once per preview family", () => {
    loadGoogleFontPreview("Roboto");
    loadGoogleFontPreview("Roboto");

    const links = document.head.querySelectorAll("link#google-font-preview-roboto-all");

    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", buildGoogleFontPreviewStylesheetHref("Roboto"));
    expect(links[0]).toHaveAttribute("rel", "stylesheet");
    expect(googleFontLinkId("Roboto", "preview")).toBe("google-font-preview-roboto-all");
  });
});
