import { afterEach, describe, expect, it, vi } from "vitest";

import {
  fetchGoogleFontPreviewSvg,
  resetGoogleFontPreviewSvgCacheForTests,
} from "@/shared/lib/google-fonts/fetch-preview-svg";
import {
  resetGoogleFontPreviewManifestForTests,
  setGoogleFontPreviewManifestForTests,
} from "@/shared/lib/google-fonts/preview-svg-manifest";

describe("fetch-preview-svg", () => {
  afterEach(() => {
    resetGoogleFontPreviewSvgCacheForTests();
    resetGoogleFontPreviewManifestForTests();
    vi.unstubAllGlobals();
  });

  it("rewrites preview svg fill to currentColor", async () => {
    setGoogleFontPreviewManifestForTests(["roboto"]);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve('<svg><path d="M0 0" fill="#111827"/></svg>'),
      }),
    );

    await expect(fetchGoogleFontPreviewSvg("Roboto")).resolves.toBe('<svg><path d="M0 0" fill="currentColor"/></svg>');
    await expect(fetchGoogleFontPreviewSvg("Roboto")).resolves.toBe('<svg><path d="M0 0" fill="currentColor"/></svg>');

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns null without fetching when preview is not in manifest", async () => {
    setGoogleFontPreviewManifestForTests(["roboto"]);

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchGoogleFontPreviewSvg("Chenla")).resolves.toBeNull();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns null for preview svgs that are not usable", async () => {
    setGoogleFontPreviewManifestForTests(["material-icons-outlined"]);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: () => Promise.resolve('<svg viewBox="0 0 4 4"><path d=""/></svg>'),
      }),
    );

    await expect(fetchGoogleFontPreviewSvg("Material Icons Outlined")).resolves.toBeNull();
  });
});
