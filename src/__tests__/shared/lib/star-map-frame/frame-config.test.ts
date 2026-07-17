import { describe, expect, it } from "vitest";

import {
  DEFAULT_STAR_MAP_CUSTOM_FRAME_ID,
  resolveRenderableStarMapCustomFrame,
  STAR_MAP_CUSTOM_FRAMES,
  starMapCustomFramesForShape,
} from "@/shared/lib/star-map-frame/catalog";
import {
  coerceStarMapFrameConfig,
  coerceStarMapFrameType,
  defaultStarMapFrameStrokeWidth,
  starMapFrameTypeToCanvasFrameType,
} from "@/shared/lib/star-map-frame/frame-config";

describe("coerceStarMapFrameType", () => {
  it("accepts known types and falls back to none", () => {
    expect(coerceStarMapFrameType("solid")).toBe("solid");
    expect(coerceStarMapFrameType("custom")).toBe("custom");
    expect(coerceStarMapFrameType("nine-slice")).toBe("none");
    expect(coerceStarMapFrameType(undefined)).toBe("none");
  });
});

describe("coerceStarMapFrameConfig", () => {
  it("returns defaults for missing config", () => {
    const frame = coerceStarMapFrameConfig(undefined, { fallbackColor: "#AABBCC", mapWidth: 800 });

    expect(frame.type).toBe("none");
    expect(frame.color).toBe("#AABBCC");
    expect(frame.opacity).toBe(100);
    expect(frame.strokeWidth).toBe(defaultStarMapFrameStrokeWidth(800));
    expect(frame.offset).toBe(0);
    expect(frame.custom.builtinId).toBe(DEFAULT_STAR_MAP_CUSTOM_FRAME_ID);
  });

  it("round-trips through a second coercion unchanged", () => {
    const frame = coerceStarMapFrameConfig(
      { type: "dashed", color: "#112233", opacity: 80, strokeWidth: 12, offset: 4 },
      { fallbackColor: "#FFFFFF", mapWidth: 600 },
    );

    expect(coerceStarMapFrameConfig(frame, { fallbackColor: "#FFFFFF", mapWidth: 600 })).toEqual(frame);
  });

  it("clamps numeric fields and rejects invalid colors", () => {
    const frame = coerceStarMapFrameConfig(
      { type: "solid", color: "red", opacity: 250, strokeWidth: -5, offset: -3 },
      { fallbackColor: "#010203" },
    );

    expect(frame.color).toBe("#010203");
    expect(frame.opacity).toBe(100);
    expect(frame.strokeWidth).toBe(1);
    // Negative offset is valid: it shifts the frame inward over the map.
    expect(frame.offset).toBe(-3);
  });

  it("clamps offset to its symmetric limits", () => {
    expect(coerceStarMapFrameConfig({ offset: -100_000 }, {}).offset).toBe(-60_000);
    expect(coerceStarMapFrameConfig({ offset: 100_000 }, {}).offset).toBe(60_000);
  });

  it("normalizes the dotted gap to slider-offset form (matches canvas-frame persistence)", () => {
    const frame = coerceStarMapFrameConfig({ type: "dotted", pattern: { gap: 45 } }, {});

    expect(frame.pattern.gapOffset).toBe(true);
  });

  it("falls back to the default custom frame for unknown ids", () => {
    const frame = coerceStarMapFrameConfig({ type: "custom", custom: { builtinId: "nope" } }, {});

    expect(frame.custom.builtinId).toBe(DEFAULT_STAR_MAP_CUSTOM_FRAME_ID);
    expect(frame.custom.params.starSize).toBe(100);
  });

  it("defaults and clamps custom.params.starSize", () => {
    expect(coerceStarMapFrameConfig(undefined, {}).custom.params.starSize).toBe(100);
    expect(
      coerceStarMapFrameConfig({ custom: { builtinId: "frame-map-4", params: { starSize: 10 } } }, {}).custom.params
        .starSize,
    ).toBe(50);
    expect(
      coerceStarMapFrameConfig({ custom: { builtinId: "frame-map-4", params: { starSize: 999 } } }, {}).custom.params
        .starSize,
    ).toBe(200);
    expect(
      coerceStarMapFrameConfig({ custom: { builtinId: "frame-map-4", params: { starSize: 150.4 } } }, {}).custom.params
        .starSize,
    ).toBe(150);
  });

  it("preserves custom.params through a second coercion", () => {
    const frame = coerceStarMapFrameConfig(
      { type: "custom", custom: { builtinId: "frame-map-4", params: { starSize: 125 } } },
      {},
    );

    expect(coerceStarMapFrameConfig(frame, {})).toEqual(frame);
  });
});

describe("starMapFrameTypeToCanvasFrameType", () => {
  it("maps line types and nulls none/custom", () => {
    expect(starMapFrameTypeToCanvasFrameType("solid")).toBe("solid");
    expect(starMapFrameTypeToCanvasFrameType("double")).toBe("double");
    expect(starMapFrameTypeToCanvasFrameType("dashed")).toBe("dashed");
    expect(starMapFrameTypeToCanvasFrameType("dotted")).toBe("dotted");
    expect(starMapFrameTypeToCanvasFrameType("none")).toBeNull();
    expect(starMapFrameTypeToCanvasFrameType("custom")).toBeNull();
  });
});

describe("catalog", () => {
  it("ships circle-only frames initially", () => {
    expect(STAR_MAP_CUSTOM_FRAMES.length).toBe(6);
    expect(starMapCustomFramesForShape("circle").length).toBe(6);
    expect(starMapCustomFramesForShape("rect").length).toBe(0);
  });
});

describe("resolveRenderableStarMapCustomFrame", () => {
  const customFrame = { type: "custom", custom: { builtinId: DEFAULT_STAR_MAP_CUSTOM_FRAME_ID } };

  it("resolves only for custom type + known id + supported shape", () => {
    expect(resolveRenderableStarMapCustomFrame(customFrame, "circle")?.id).toBe(DEFAULT_STAR_MAP_CUSTOM_FRAME_ID);
    expect(resolveRenderableStarMapCustomFrame(customFrame, "rect")).toBeNull();
    expect(resolveRenderableStarMapCustomFrame({ ...customFrame, type: "solid" }, "circle")).toBeNull();
    expect(resolveRenderableStarMapCustomFrame({ type: "custom", custom: { builtinId: "nope" } }, "circle")).toBeNull();
  });
});
