import { describe, expect, it } from "vitest";

import { createElement } from "@/entities/project/editor/defaults";
import { ProjectElementType } from "@/server/modules/common/enums";
import { getElementDefaults } from "@/server/modules/editor/element-defaults";
import { normalizeConfig } from "@/server/modules/editor/normalize-config";
import { normalizeStarMapConfig } from "@/shared/api/utils";
import { coerceStarMapShape, STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";

// Non-contextual keys that must be identical everywhere (width is contextual — the
// element's on-canvas size — so it is compared only for the normalization fallback).
const SHARED_KEYS = Object.keys(STAR_MAP_DEFAULTS).filter((key) => key !== "width") as Array<
  keyof typeof STAR_MAP_DEFAULTS
>;

function subset(config: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(SHARED_KEYS.map((key) => [key, config[key]]));
}

const EXPECTED = subset(STAR_MAP_DEFAULTS);

describe("STAR_MAP_DEFAULTS", () => {
  it("pins the canonical defaults (regression guard against drift)", () => {
    expect(STAR_MAP_DEFAULTS.time).toBe("21:00:00");
    expect(STAR_MAP_DEFAULTS.showDSOs).toBe(true);
    expect(STAR_MAP_DEFAULTS.showDSONames).toBe(true);
    expect(STAR_MAP_DEFAULTS.lang).toBe("en");
    expect(STAR_MAP_DEFAULTS.shape).toBe("circle");
  });
});

describe("coerceStarMapShape", () => {
  it("maps legacy 'square' to 'rect' consistently", () => {
    expect(coerceStarMapShape("square")).toBe("rect");
    expect(coerceStarMapShape("rect")).toBe("rect");
    expect(coerceStarMapShape("circle")).toBe("circle");
    expect(coerceStarMapShape("nonsense")).toBe("circle");
    expect(coerceStarMapShape(undefined)).toBe("circle");
  });
});

describe("client/server star-map defaults are aligned (M3)", () => {
  it("client createElement matches the shared defaults", () => {
    const element = createElement("star-map", 0);

    expect(subset(element.config as unknown as Record<string, unknown>)).toEqual(EXPECTED);
  });

  it("server getElementDefaults matches the shared defaults", () => {
    const { config } = getElementDefaults(ProjectElementType.StarMap);

    expect(subset(config)).toEqual(EXPECTED);
  });

  it("client and server normalization fill the same defaults for an empty config", () => {
    const clientNorm = normalizeStarMapConfig({});
    const serverNorm = normalizeConfig(ProjectElementType.StarMap, {}, 600, 800, "#ffffff");

    expect(subset(clientNorm as unknown as Record<string, unknown>)).toEqual(EXPECTED);
    expect(subset(serverNorm)).toEqual(EXPECTED);
    // Width fallback is shared too.
    expect((clientNorm as unknown as Record<string, unknown>).width).toBe(STAR_MAP_DEFAULTS.width);
    expect(serverNorm.width).toBe(STAR_MAP_DEFAULTS.width);
  });

  it("client and server normalize legacy shape 'square' to 'rect' identically", () => {
    const clientNorm = normalizeStarMapConfig({ shape: "square" });
    const serverNorm = normalizeConfig(ProjectElementType.StarMap, { shape: "square" }, 600, 800, "#ffffff");

    expect(clientNorm.shape).toBe("rect");
    expect(serverNorm.shape).toBe("rect");
  });
});
