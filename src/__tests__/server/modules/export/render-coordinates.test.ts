import { describe, expect, it } from "vitest";

import { createElement } from "@/entities/project";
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

  it("renders coordinates from the selected Star map", () => {
    const starMap = createElement("star-map", 0);

    if (starMap.type !== "star-map") {
      throw new Error("Expected a Star map element.");
    }

    starMap.config.lat = 48.8566;
    starMap.config.lon = 2.3522;

    const element = coordinatesElement("Buda");

    element.config.starMapSourceElementId = starMap.id;

    const svg = renderCoordinates(element, new Map(), [starMap]);

    expect(svg).toContain("48.8566° N");
    expect(svg).toContain("2.3522° E");
  });

  it("renders the location description above coordinates", () => {
    const element = coordinatesElement("Buda");

    element.config.locationDescription = "Moscow, Russia";

    const svg = renderCoordinates(element, new Map());

    expect(svg).toContain("Moscow, Russia");
  });

  it("renders the linked star map search label when sync is enabled", () => {
    const starMap = createElement("star-map", 0);

    if (starMap.type !== "star-map") {
      throw new Error("Expected a Star map element.");
    }

    starMap.config.locationLabel = "Bega Valley Shire Council, Australia";

    const element = coordinatesElement("Buda");

    element.config.locationDescription = "Moskow";
    element.config.useStarMapLocationLabel = true;
    element.config.starMapSourceElementId = starMap.id;

    const svg = renderCoordinates(element, new Map(), [starMap]);

    expect(svg).toContain("Bega Valley Shire Council, Australia");
    expect(svg).not.toContain("Moskow");
  });

  it("renders the selected location separator", () => {
    const element = coordinatesElement("Buda");

    element.config.locationDescription = "Paris";
    element.config.locationSeparator = "bullet";

    const svg = renderCoordinates(element, new Map());

    expect(svg).toContain("Paris · 48.8566° N, 2.3522° E");
  });

  it("hides coordinates when only the location is enabled", () => {
    const element = coordinatesElement("Buda");

    element.config.locationDescription = "Paris";
    element.config.showCoordinates = false;

    const svg = renderCoordinates(element, new Map());

    expect(svg).toContain("Paris");
    expect(svg).not.toContain("48.8566° N");
  });

  it("renders the selected coordinate format", () => {
    const element = coordinatesElement("Buda");

    element.config.format = "dms";

    const svg = renderCoordinates(element, new Map());

    expect(svg).toContain("48° 51′ 24″ N");
    expect(svg).toContain("2° 21′ 08″ E");
  });
});
