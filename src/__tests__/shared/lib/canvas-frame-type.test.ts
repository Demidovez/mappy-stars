import { describe, expect, it } from "vitest";

import { ProjectElementType } from "@/server/modules/common/enums";
import { normalizeConfig } from "@/server/modules/editor/normalize-config";
import {
  buildCanvasFrameLineSpec,
  canvasFrameCornerRadiusPxFromPercent,
  DEFAULT_CANVAS_FRAME_PATTERN,
} from "@/shared/lib/canvas-frame-type";
import { buildCanvasFrameNineSliceMarkup } from "@/shared/lib/frame-nine-slice/build-nine-slice-markup";
import { defaultFrameNineSliceSource } from "@/shared/lib/frame-nine-slice/source";
import { tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";

const MOCK_FRAME_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect x="20" y="20" width="360" height="360" fill="none" stroke="#000000" stroke-width="8"/>
</svg>
`.trim();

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

  it("applies dashed stroke pattern", () => {
    const spec = buildCanvasFrameLineSpec(800, 1200, "dashed", 20, 8, 0, {
      ...DEFAULT_CANVAS_FRAME_PATTERN,
      dashLength: 10,
      gap: 50,
    });

    expect(spec.rects[0]?.strokeDasharray).toBeTruthy();
  });
});

describe("buildCanvasFrameNineSliceMarkup", () => {
  it("renders eight positioned regions for a square source", () => {
    const tinted = tintShapeSvg(MOCK_FRAME_SVG, "#ff0000", 100);

    const markup = buildCanvasFrameNineSliceMarkup(tinted, {
      posterW: 800,
      posterH: 1200,
      inset: 30,
      frameThickness: 40,
      slice: { top: 100, right: 100, bottom: 100, left: 100 },
      sourceSize: { width: 400, height: 400 },
    });

    expect(markup).toContain('viewBox="0 0 800 1200"');
    expect(markup.match(/<svg\b/g)?.length).toBeGreaterThanOrEqual(8);
    expect(markup).toContain('stroke="#ff0000"');
  });
});
