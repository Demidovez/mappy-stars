import { describe, expect, it } from "vitest";

import {
  DEFAULT_IMAGE_ELEMENT_FILENAME,
  DEFAULT_IMAGE_ELEMENT_SRC,
  imageLayerSupportsRasterControls,
} from "@/shared/lib/default-image-element";

describe("default image element constants", () => {
  it("serves the placeholder filename from the public root", () => {
    expect(DEFAULT_IMAGE_ELEMENT_SRC).toBe(`/${DEFAULT_IMAGE_ELEMENT_FILENAME}`);
  });
});

describe("imageLayerSupportsRasterControls", () => {
  it("supports controls when the layer has gallery art", () => {
    expect(imageLayerSupportsRasterControls("image-123")).toBe(true);
  });

  it("supports controls for empty ids because the built-in placeholder always renders", () => {
    expect(imageLayerSupportsRasterControls("")).toBe(true);
    expect(imageLayerSupportsRasterControls("   ")).toBe(true);
  });
});
