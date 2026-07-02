import { describe, expect, it } from "vitest";

import { type UserImageSummary } from "@/shared/api/types";
import {
  collectGalleryImageTypes,
  filterGalleryImagesByTypes,
  galleryImageExtension,
} from "@/shared/lib/gallery-list-view";

const defaultIsoDate = "2026-01-01T00:00:00.000Z";

function makeImage(overrides: Partial<UserImageSummary> & Pick<UserImageSummary, "id" | "mimeType">): UserImageSummary {
  return {
    createdAt: defaultIsoDate,
    displayName: overrides.displayName ?? "image",
    heightPx: null,
    sizeBytes: 1024,
    updatedAt: defaultIsoDate,
    widthPx: null,
    ...overrides,
  };
}

describe("galleryImageExtension", () => {
  it("maps known mime types to short extensions", () => {
    expect(galleryImageExtension("image/svg+xml")).toBe("svg");
    expect(galleryImageExtension("image/jpeg")).toBe("jpg");
    expect(galleryImageExtension("image/png")).toBe("png");
  });
});

describe("collectGalleryImageTypes", () => {
  it("returns unique extensions in display order", () => {
    const images = [
      makeImage({ id: "1", mimeType: "image/png" }),
      makeImage({ id: "2", mimeType: "image/jpeg" }),
      makeImage({ id: "3", mimeType: "image/svg+xml" }),
      makeImage({ id: "4", mimeType: "image/png" }),
    ];

    expect(collectGalleryImageTypes(images)).toEqual(["svg", "jpg", "png"]);
  });
});

describe("filterGalleryImagesByTypes", () => {
  const images = [
    makeImage({ id: "1", mimeType: "image/jpeg", displayName: "photo" }),
    makeImage({ id: "2", mimeType: "image/svg+xml", displayName: "shape" }),
  ];

  it("returns all images when no types are enabled", () => {
    expect(filterGalleryImagesByTypes(images, new Set())).toEqual(images);
  });

  it("keeps only images whose extension is enabled", () => {
    expect(filterGalleryImagesByTypes(images, new Set(["svg"]))).toEqual([images[1]]);
    expect(filterGalleryImagesByTypes(images, new Set(["jpg", "svg"]))).toEqual(images);
  });
});
