// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";

import {
  buildGoogleFontPreviewStylesheetHref,
  buildGoogleFontRenderStylesheetHref,
} from "@/shared/lib/google-fonts/build-css-url";
import { googleFontLinkId } from "@/shared/lib/google-fonts/encode-family";
import {
  loadGoogleFontForRender,
  loadGoogleFontPreview,
  loadGoogleFontPreviewBatch,
  resetGoogleFontStylesheetsForTests,
} from "@/shared/lib/google-fonts/load-google-font";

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

  it("injects immutable batch stylesheets per chunk and skips already loaded chunks", () => {
    loadGoogleFontPreviewBatch(["Roboto", "Open Sans"]);
    loadGoogleFontPreviewBatch(["Roboto", "Open Sans"]);

    const initialBatchLinks = document.head.querySelectorAll("link[id^='google-font-preview-batch-']");

    expect(initialBatchLinks).toHaveLength(1);

    const firstHref = initialBatchLinks[0]?.getAttribute("href");

    loadGoogleFontPreviewBatch(["Inter", "Roboto"]);

    const batchLinks = document.head.querySelectorAll("link[id^='google-font-preview-batch-']");

    expect(batchLinks).toHaveLength(2);
    expect(batchLinks[0]).toHaveAttribute("href", firstHref);
    expect(batchLinks[1]).toHaveAttribute(
      "href",
      "/api/google-fonts/css?family=Inter&family=Roboto&text=InterRob&display=swap",
    );
  });

  it("splits large visible sets into multiple batch chunks", () => {
    const families = Array.from({ length: 10 }, (_, index) => `Font ${index}`);

    loadGoogleFontPreviewBatch(families);

    expect(document.head.querySelectorAll("link[id^='google-font-preview-batch-']")).toHaveLength(2);
  });

  it("injects a weight-specific render stylesheet link", () => {
    loadGoogleFontForRender("Inter", 600);

    const links = document.head.querySelectorAll("link#google-font-render-inter-600");

    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", buildGoogleFontRenderStylesheetHref("Inter", 600));
    expect(googleFontLinkId("Inter", "render", 600)).toBe("google-font-render-inter-600");
  });
});
