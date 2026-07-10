import { describe, expect, it } from "vitest";

import { ProjectElementType } from "@/server/modules/common/enums";
import { normalizeConfig } from "@/server/modules/editor/normalize-config";
import {
  buildCanvasFrameLineSpec,
  canvasFrameCornerRadiusPxFromPercent,
  DEFAULT_CANVAS_FRAME_PATTERN,
} from "@/shared/lib/canvas-frame-type";
import { defaultFrameNineSliceSource } from "@/shared/lib/frame-nine-slice/source";

describe("normalizeConfig canvas-frame", () => {
  it("defaults legacy configs to solid line frame and migrates px border radius to percent", () => {
    const result = normalizeConfig(
      ProjectElementType.CanvasFrame,
      {
        color: "#111111",
        strokeWidth: 12,
        inset: 20,
        borderRadius: 4,
      },
      1000,
      1400,
    );

    expect(result).toMatchObject({
      color: "#111111",
      strokeWidth: 12,
      inset: 20,
      type: "solid",
      opacity: 100,
      pattern: DEFAULT_CANVAS_FRAME_PATTERN,
      borderRadiusUnit: "percent",
    });
    expect(result.borderRadius).toBeGreaterThan(0);
    expect(result.borderRadius).toBeLessThanOrEqual(100);
    expect(result).not.toHaveProperty("nineSlice");
  });

  it("keeps percent border radius when borderRadiusUnit is percent", () => {
    const result = normalizeConfig(
      ProjectElementType.CanvasFrame,
      {
        color: "#111111",
        strokeWidth: 12,
        inset: 20,
        borderRadius: 40,
        borderRadiusUnit: "percent",
      },
      1000,
      1400,
    );

    expect(result).toMatchObject({
      borderRadius: 40,
      borderRadiusUnit: "percent",
    });
  });

  it("keeps nine-slice config and clears border radius", () => {
    const nineSlice = defaultFrameNineSliceSource();

    const result = normalizeConfig(
      ProjectElementType.CanvasFrame,
      {
        color: "#ffffff",
        type: "nine-slice",
        opacity: 80,
        pattern: DEFAULT_CANVAS_FRAME_PATTERN,
        strokeWidth: 30,
        inset: 10,
        borderRadius: 50,
        nineSlice,
      },
      1000,
      1000,
    );

    expect(result).toMatchObject({
      type: "nine-slice",
      opacity: 80,
      borderRadius: 0,
      nineSlice,
    });
  });
});

describe("buildCanvasFrameLineSpec", () => {
  it("maps corner roundness percent to poster px radius", () => {
    expect(canvasFrameCornerRadiusPxFromPercent(50, 200)).toBe(100);
    expect(canvasFrameCornerRadiusPxFromPercent(100, 80)).toBe(80);
    expect(canvasFrameCornerRadiusPxFromPercent(0, 80)).toBe(0);
  });

  it("builds double frame as two rects", () => {
    const spec = buildCanvasFrameLineSpec(800, 1200, "double", 40, 24, 0, {
      ...DEFAULT_CANVAS_FRAME_PATTERN,
      lineWeight: 30,
      lineGap: 20,
    });

    expect(spec.kind).toBe("stroke-rects");
    expect(spec.rects).toHaveLength(2);
  });

  it("offsets inner double-frame corner radius by line gap and thickness", () => {
    const spec = buildCanvasFrameLineSpec(800, 1200, "double", 40, 24, 50, {
      ...DEFAULT_CANVAS_FRAME_PATTERN,
      lineWeight: 45,
      lineGap: 50,
    });

    const lineStroke = 10.8;
    const gap = 12;
    const [outer, inner] = spec.rects;

    expect(outer?.rx).toBeGreaterThan(0);
    expect(inner?.rx).toBeCloseTo((outer?.rx ?? 0) - (lineStroke + gap));
    expect(inner?.ry).toBe(inner?.rx);
  });

  it("applies dashed stroke pattern", () => {
    const spec = buildCanvasFrameLineSpec(800, 1200, "dashed", 20, 8, 0, {
      ...DEFAULT_CANVAS_FRAME_PATTERN,
      dashLength: 10,
      gap: 50,
    });

    expect(spec.paths?.[0]?.strokeDasharray).toBeTruthy();
  });

  it("uses corner-aligned dots instead of a dotted rect stroke", () => {
    const spec = buildCanvasFrameLineSpec(800, 1200, "dotted", 20, 8, 0, DEFAULT_CANVAS_FRAME_PATTERN);

    expect(spec.rects).toHaveLength(0);
    expect((spec.dots ?? []).length).toBeGreaterThan(4);
  });
});
