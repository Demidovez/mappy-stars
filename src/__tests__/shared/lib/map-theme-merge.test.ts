import { describe, expect, it } from "vitest";

import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";

describe("mergeStarMapThemeDefaults", () => {
  it("returns default layers when given minimal config", () => {
    const result = mergeStarMapThemeDefaults({});

    expect(result.layers.background).toBeDefined();
    expect(result.layers.stars).toBeDefined();
    expect(result.layers["star-names"]).toBeDefined();
    expect(result.layers.grid).toBeDefined();
  });

  it("uses provided backgroundColor", () => {
    const result = mergeStarMapThemeDefaults({ backgroundColor: "#ff0000" });

    expect(result.layers.background?.fill).toBe("#ff0000");
  });

  it("uses provided starColor", () => {
    const result = mergeStarMapThemeDefaults({ starColor: "#00ff00" });

    expect(result.layers.stars?.fill).toBe("#00ff00");
  });

  it("falls back to defaults for missing colors", () => {
    const result = mergeStarMapThemeDefaults({});

    expect(result.layers.background?.fill).toBe("#000000");
    // starColor defaults to #FFFFFF (uppercase from coerceStarColorRaw)
    expect(result.layers.stars?.fill).toBe("#FFFFFF");
  });

  it("overrides stars fill with config starColor (intentional behavior)", () => {
    // mergeStarMapThemeDefaults always sets stars.fill from starColor in config
    const result = mergeStarMapThemeDefaults({
      starColor: "#00ff00",
      mapTheme: {
        layers: {
          stars: { fill: "#ff0000", fillOpacity: 0.5 },
        },
      },
    });

    // stars.fill is overridden by config starColor
    expect(result.layers.stars?.fill).toBe("#00ff00");
    // But fillOpacity from mapTheme is preserved
    expect(result.layers.stars?.fillOpacity).toBe(0.5);
  });

  it("defaults milky-way fill to starColor when not set", () => {
    const result = mergeStarMapThemeDefaults({ starColor: "#00ff00" });

    expect(result.layers["milky-way"]?.fill).toBe("#00ff00");
    expect(result.layers["milky-way"]?.fillOpacity).toBe(0.85);
  });

  it("preserves a distinct milky-way fill independent of starColor", () => {
    const result = mergeStarMapThemeDefaults({
      starColor: "#00ff00",
      mapTheme: {
        layers: {
          "milky-way": { fill: "#ff00ff", fillOpacity: 0.5 },
        },
      },
    });

    // Unlike stars, milky-way fill is user-editable and must not be overridden by starColor.
    expect(result.layers["milky-way"]?.fill).toBe("#ff00ff");
    expect(result.layers["milky-way"]?.fillOpacity).toBe(0.5);
  });

  it("adds label defaults for all label layers", () => {
    const result = mergeStarMapThemeDefaults({});

    const labelLayers = [
      "star-names",
      "star-designations",
      "const-names",
      "planet-names",
      "dso-names",
      "grid-values-lon",
      "grid-values-lat",
    ];

    for (const layer of labelLayers) {
      expect(result.layers[layer]).toBeDefined();
      expect(result.layers[layer]?.fontFamily).toBe("Inter, system-ui, sans-serif");
      expect(result.layers[layer]?.fontSize).toBe(11);
      expect(result.layers[layer]?.fontWeight).toBe(400);
    }
  });
});
