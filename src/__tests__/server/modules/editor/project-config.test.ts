import { describe, expect, it } from "vitest";

import {
  createDefaultProjectConfig,
  mergeProjectConfig,
  parseProjectConfig,
  PROJECT_CONFIG_VERSION,
} from "@/server/modules/editor/project-config";

import type { ProjectConfig } from "@/entities/project/types";
import type { ProjectConfigInput } from "@/server/modules/editor/project-config";

function parseTestConfig(raw: unknown): ProjectConfig {
  return parseProjectConfig(raw);
}

function createTestDefaultConfig(): ProjectConfig {
  return createDefaultProjectConfig();
}

function mergeTestConfig(existing: ProjectConfig, input: ProjectConfigInput): ProjectConfig {
  return mergeProjectConfig(existing, input);
}

describe("parseProjectConfig", () => {
  it("parses JSON string and applies defaults", () => {
    const config = parseTestConfig(
      JSON.stringify({
        width: 3000,
        height: 4000,
        background: { color: "#112233" },
      }),
    );

    expect(config.version).toBe(PROJECT_CONFIG_VERSION);
    expect(config.width).toBe(3000);
    expect(config.height).toBe(4000);
    expect(config.background.color).toBe("#112233");
    expect(config.background.imageId).toBeNull();
    expect(Array.isArray(config.elements)).toBe(true);
    expect(config.posterSizePresetId).toBe("custom");
  });

  it("infers posterSizePresetId from dimensions for legacy configs", () => {
    const config = parseTestConfig({
      width: 2480,
      height: 3508,
    });

    expect(config.posterSizePresetId).toBe("a4");
  });

  it("preserves explicit posterSizePresetId", () => {
    const config = parseTestConfig({
      width: 2480,
      height: 3508,
      posterSizePresetId: "custom",
    });

    expect(config.posterSizePresetId).toBe("custom");
  });

  it("returns defaults for invalid input", () => {
    const config = parseTestConfig(null);
    const defaults = createTestDefaultConfig();

    expect(config.version).toBe(PROJECT_CONFIG_VERSION);
    expect(config.width).toBe(defaults.width);
    expect(config.height).toBe(defaults.height);
    expect(config.posterSizePresetId).toBe("a3");
    expect(config.background.color).toBe(defaults.background.color);
  });
});

describe("createDefaultProjectConfig", () => {
  it("matches the white A3 starter layout template", () => {
    const config = createTestDefaultConfig();

    expect(config.posterSizePresetId).toBe("a3");
    expect(config.background).toMatchObject({
      color: "#ffffff",
      imageId: null,
      objectFit: "cover",
      objectPosition: "center",
      imageVisible: true,
    });
    expect(config.elements).toHaveLength(5);
    expect(config.elements.map((element) => element.type)).toEqual([
      "star-map",
      "date",
      "divider",
      "text",
      "canvas-frame",
    ]);

    const starMap = config.elements[0];
    const divider = config.elements[2];
    const frame = config.elements[4];

    expect(starMap?.config).toMatchObject({
      backgroundColor: "#000000",
      starColor: "#ffffff",
      shape: "circle",
    });
    expect(divider?.config).toMatchObject({
      type: "custom-shape",
      customShape: { kind: "builtin", builtinId: "floral-scroll-b" },
    });
    expect(frame?.config).toMatchObject({
      color: "#000000",
      strokeWidth: 35,
      inset: 140,
    });
  });
});

describe("mergeProjectConfig", () => {
  it("deep-merges background and replaces elements when provided", () => {
    const existing = createTestDefaultConfig();

    const merged = mergeTestConfig(existing, {
      background: { imageVisible: false },
      elements: [
        {
          type: "text",
          x: 0,
          y: 0,
          width: 100,
          height: 50,
          name: "Title",
        },
      ],
    });

    expect(merged.background.imageVisible).toBe(false);
    expect(merged.background.color).toBe(existing.background.color);
    expect(merged.elements).toHaveLength(1);
    expect(merged.elements[0]?.name).toBe("Title");
  });

  it("keeps existing elements when elements are omitted", () => {
    const existing = createTestDefaultConfig();
    const merged = mergeTestConfig(existing, { width: 2000 });

    expect(merged.width).toBe(2000);
    expect(merged.elements).toEqual(existing.elements);
  });

  it("keeps existing posterSizePresetId when omitted from save payload", () => {
    const existing = { ...createTestDefaultConfig(), posterSizePresetId: "a4" as const };
    const merged = mergeTestConfig(existing, { width: 3508, height: 4961 });

    expect(merged.posterSizePresetId).toBe("a4");
  });

  it("updates posterSizePresetId when provided with dimension change", () => {
    const existing = { ...createTestDefaultConfig(), posterSizePresetId: "a4" as const };

    const merged = mergeTestConfig(existing, {
      width: 3508,
      height: 4961,
      posterSizePresetId: "a3",
    });

    expect(merged.posterSizePresetId).toBe("a3");
    expect(merged.width).toBe(3508);
    expect(merged.height).toBe(4961);
  });
});
