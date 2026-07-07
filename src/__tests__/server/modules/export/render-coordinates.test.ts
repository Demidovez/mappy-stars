import { describe, expect, it } from "vitest";

import { renderCoordinates } from "@/server/modules/export/element-renderers/render-coordinates";
import { exportFontRegistryKey } from "@/server/modules/export/export-font-registry";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";

import type { RenderableElement } from "@/server/modules/export/element-renderers/types";
import type opentype from "opentype.js";

function createMockFont(): opentype.Font {
  return {
    getAdvanceWidth: () => 10,
    getPath: (_char: string, x: number, y: number) => ({
      toPathData: () => `M${x} ${y} L${x + 10} ${y}`,
    }),
  };
}

function coordinatesElement(family: string): RenderableElement {
  return {
    config: {
      align: "center",
      color: "#000000",
      fontFamily: family,
      fontSize: 28,
      lat: 55.7558,
      lon: 37.6173,
    },
    height: 80,
    id: "coords-1",
    layerOrder: 0,
    type: "coordinates",
    visible: true,
    width: 300,
    x: 100,
    y: 200,
  } as unknown as RenderableElement;
}

describe("renderCoordinates", () => {
  it("uses snapped font weight for registry lookup", () => {
    const family = "Buda";
    const snappedWeight = snapGoogleFontWeight(family, 400);
    const fonts = new Map([[exportFontRegistryKey(family, snappedWeight), createMockFont()]]);
    const svg = renderCoordinates(coordinatesElement(family), fonts);

    expect(snappedWeight).toBe(300);
    expect(svg).toContain("<path");
    expect(svg).not.toContain("<text");
  });

  it("falls back to svg text when snapped weight is missing from the registry", () => {
    const svg = renderCoordinates(coordinatesElement("Buda"), new Map());

    expect(svg).toContain("<text");
    expect(svg).not.toContain("<path");
  });
});
