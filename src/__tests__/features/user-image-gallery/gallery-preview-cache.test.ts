import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildGalleryPreviewMap,
  clearGalleryPreviewCache,
  evictGalleryPreview,
  getGalleryPreviewUrl,
  releaseDetachedPreviewUrls,
  setGalleryPreviewUrl,
  syncGalleryPreviewCache,
} from "@/features/user-image-gallery/gallery-preview-cache";

describe("galleryPreviewCache", () => {
  afterEach(() => {
    clearGalleryPreviewCache();
    vi.restoreAllMocks();
  });

  it("reuses blob url for the same image id", () => {
    const blob = new Blob(["thumb"], { type: "image/webp" });
    const first = setGalleryPreviewUrl("img-1", blob);
    const second = setGalleryPreviewUrl("img-1", blob);

    expect(second).toBe(first);
    expect(getGalleryPreviewUrl("img-1")).toBe(first);
  });

  it("builds a preview map from cached ids only", () => {
    const blob = new Blob(["thumb"], { type: "image/webp" });

    setGalleryPreviewUrl("img-1", blob);
    setGalleryPreviewUrl("img-2", blob);

    expect(buildGalleryPreviewMap(["img-1", "img-3"])).toEqual({
      "img-1": getGalleryPreviewUrl("img-1"),
    });
  });

  it("evicts deleted ids and prunes stale cache entries", () => {
    const blob = new Blob(["thumb"], { type: "image/webp" });
    const keepUrl = setGalleryPreviewUrl("keep", blob);
    const dropUrl = setGalleryPreviewUrl("drop", blob);

    evictGalleryPreview("drop");
    syncGalleryPreviewCache(["keep"]);

    expect(getGalleryPreviewUrl("drop")).toBeUndefined();
    expect(getGalleryPreviewUrl("keep")).toBe(keepUrl);

    URL.revokeObjectURL = vi.fn();
    clearGalleryPreviewCache();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(keepUrl);
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(dropUrl);
  });

  it("revokes detached session urls but keeps module cache urls", () => {
    const blob = new Blob(["thumb"], { type: "image/webp" });
    const cachedUrl = setGalleryPreviewUrl("cached", blob);
    const orphanUrl = URL.createObjectURL(blob);

    URL.revokeObjectURL = vi.fn();

    releaseDetachedPreviewUrls({
      cached: cachedUrl,
      orphan: orphanUrl,
    });

    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(orphanUrl);
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(cachedUrl);
    expect(getGalleryPreviewUrl("cached")).toBe(cachedUrl);
  });
});
