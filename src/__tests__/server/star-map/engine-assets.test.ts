import path from "node:path";

import { describe, expect, it } from "vitest";

import { assertEngineAssetsPresent, ENGINE_MODULE_FILES } from "@/server/star-map/engine-assets";

const REAL_ASSETS_DIR = process.env.STAR_MAP_ASSETS_DIR ?? path.join(process.cwd(), "star-map-assets");

describe("star-map engine assets", () => {
  it("lists the engine modules the loader depends on", () => {
    expect(ENGINE_MODULE_FILES.length).toBeGreaterThan(0);
  });

  it("all vendored engine modules are present on disk (catches a broken deploy)", () => {
    expect(() => assertEngineAssetsPresent(REAL_ASSETS_DIR)).not.toThrow();
  });

  it("throws loudly when the engine directory is missing", () => {
    expect(() => assertEngineAssetsPresent(path.join(process.cwd(), "does-not-exist-star-map-assets"))).toThrow(
      /engine assets missing/i,
    );
  });
});
