import { describe, expect, it } from "vitest";

import {
  normalizeStarMapConfig,
  patchStarMapDimensionsForResize,
  starMapGeometryConfigJson,
  starMapPreviewConfigJson,
} from "@/shared/api/utils";

import type { StarMapConfig, StarMapElement } from "@/shared/api/types";

type StarMapGeometryJson = Pick<StarMapConfig, "date" | "lang" | "lat" | "lon" | "shape" | "time" | "timezone"> &
  Partial<Pick<StarMapConfig, "backgroundColor" | "starColor">>;

const baseElement: StarMapElement = {
  id: "sm-1",
  type: "star-map",
  name: "Star Map",
  layerOrder: 0,
  x: 100,
  y: 100,
  width: 600,
  height: 600,
  rotation: 0,
  locked: false,
  visible: true,
  config: {
    backgroundColor: "#000000",
    date: "2024-06-21",
    lang: "en",
    lat: 55.7558,
    lon: 37.6173,
    coordinateInputFormat: "decimal",
    mapTheme: { layers: {} },
    shape: "circle",
    showConstellationBoundaries: false,
    showConstellationLines: true,
    showConstellationNames: true,
    showDSONames: false,
    showDSOs: false,
    showEclipticLine: false,
    showEquatorialLine: false,
    showGalacticPlane: false,
    showGrid: true,
    showMilkyWay: true,
    showPlanetNames: true,
    showPlanets: true,
    showStarNames: true,
    showStars: true,
    showSupergalacticPlane: false,
    starColor: "#ffffff",
    time: "21:00:00",
    timezone: 3,
    useSpectralColors: false,
    width: 600,
  },
};

describe("normalizeStarMapConfig", () => {
  it("fills defaults for missing fields", () => {
    const result = normalizeStarMapConfig({});

    expect(result.shape).toBe("circle");
    expect(result.date).toBeTruthy();
    expect(typeof result.lat).toBe("number");
    expect(result.showStars).toBe(true);
    expect(result.showMilkyWay).toBe(true);
    expect(result.showGrid).toBe(true);
  });

  it("preserves provided values", () => {
    const result = normalizeStarMapConfig({
      backgroundColor: "#ff0000",
      date: "2024-01-01",
      lat: 0,
      lon: 0,
    });

    expect(result.backgroundColor).toBe("#ff0000");
    expect(result.date).toBe("2024-01-01");
    expect(result.lat).toBe(0);
    expect(result.lon).toBe(0);
  });

  it("normalizes time to include seconds", () => {
    const result = normalizeStarMapConfig({ time: "21:00" });

    expect(result.time).toBe("21:00:00");
  });

  it("coerces rect shape", () => {
    const result = normalizeStarMapConfig({ shape: "rect" });

    expect(result.shape).toBe("rect");
  });

  it("coerces square to rect shape", () => {
    const result = normalizeStarMapConfig({ shape: "square" });

    expect(result.shape).toBe("rect");
  });
});

describe("patchStarMapDimensionsForResize", () => {
  it("keeps circle shape square", () => {
    const result = patchStarMapDimensionsForResize(baseElement, 800, 400);

    expect(result.width).toBe(400);
    expect(result.height).toBe(400);
  });

  it("center anchor is preserved (center stays at same poster position)", () => {
    const result = patchStarMapDimensionsForResize({ ...baseElement, x: 0, y: 0, width: 600, height: 600 }, 400, 400);

    // Original center: (0+300, 0+300) = (300, 300)
    // New size: 400×400, so new x = 300 - 200 = 100
    expect(result.x).toBe(100);
    expect(result.y).toBe(100);
  });

  it("enforces minimum side for star maps", () => {
    const result = patchStarMapDimensionsForResize(baseElement, 10, 10);

    expect(result.width).toBeGreaterThanOrEqual(32);
    expect(result.height).toBeGreaterThanOrEqual(32);
  });
});

describe("starMapPreviewConfigJson", () => {
  it("serializes normalized config without the frame (overlay-only, never affects the baked raster)", () => {
    const config = normalizeStarMapConfig({});
    const json = starMapPreviewConfigJson(config);
    const { frame: _frame, ...configWithoutFrame } = config;

    expect(config.frame).toBeDefined();
    expect(JSON.parse(json)).toEqual(configWithoutFrame);
  });
});

describe("starMapGeometryConfigJson", () => {
  it("includes only geometry fields", () => {
    const config = normalizeStarMapConfig({});
    const json = starMapGeometryConfigJson(config);
    const parsed = JSON.parse(json) as StarMapGeometryJson;

    expect(parsed.date).toBeDefined();
    expect(parsed.time).toBeDefined();
    expect(parsed.lat).toBeDefined();
    expect(parsed.lon).toBeDefined();
    expect(parsed.timezone).toBeDefined();
    expect(parsed.shape).toBeDefined();
    expect(parsed.lang).toBeDefined();
    expect(parsed.starColor).toBeUndefined();
    expect(parsed.backgroundColor).toBeUndefined();
  });
});
