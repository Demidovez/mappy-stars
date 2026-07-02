import { describe, expect, it } from "vitest";

import {
  GALLERY_SVG_ORIGINAL_MAX_BYTES,
  shouldUseOriginalSvgForGalleryPreview,
} from "@/shared/lib/gallery-svg-preview";

describe("shouldUseOriginalSvgForGalleryPreview", () => {
  it("returns true for small svg files", () => {
    expect(shouldUseOriginalSvgForGalleryPreview("image/svg+xml", 12_000)).toBe(true);
    expect(shouldUseOriginalSvgForGalleryPreview("image/svg+xml", GALLERY_SVG_ORIGINAL_MAX_BYTES)).toBe(true);
  });

  it("returns false for large svg files and non-svg images", () => {
    expect(shouldUseOriginalSvgForGalleryPreview("image/svg+xml", GALLERY_SVG_ORIGINAL_MAX_BYTES + 1)).toBe(false);
    expect(shouldUseOriginalSvgForGalleryPreview("image/png", 1024)).toBe(false);
    expect(shouldUseOriginalSvgForGalleryPreview("image/svg+xml", 0)).toBe(false);
  });
});
