import { describe, expect, it } from "vitest";

import {
  buildCornerAlignedDashedStrokePaths,
  type CanvasFrameDashedStrokeSpec,
  fitCornerAlignedDashPattern,
} from "@/shared/lib/canvas-frame-dashed-stroke";
import { buildCanvasFrameLineSpec, DEFAULT_CANVAS_FRAME_PATTERN } from "@/shared/lib/canvas-frame-type";

describe("fitCornerAlignedDashPattern", () => {
  it("fits dash and gap so the path ends on a dash segment", () => {
    const { dash, gap } = fitCornerAlignedDashPattern(420, 24, 18);
    const gapCount = (420 - dash) / (dash + gap);

    expect(gapCount).toBeCloseTo(Math.round(gapCount), 5);
    expect(dash + Math.round(gapCount) * (dash + gap)).toBeCloseTo(420, 5);
  });
});

describe("buildCornerAlignedDashedStrokePaths", () => {
  it("renders solid corner fills and dashed straight segments for a sharp-corner frame", () => {
    const spec: CanvasFrameDashedStrokeSpec = buildCornerAlignedDashedStrokePaths(
      { x: 10, y: 20, width: 300, height: 500, rx: 0, ry: 0 },
      8,
      24,
      18,
    );

    const { fills, strokes } = spec;

    expect(fills).toHaveLength(4);
    expect(strokes).toHaveLength(4);
    expect(strokes[0]?.strokeDasharray).toBeTruthy();
    expect(strokes[0]?.strokeWidth).toBe(8);
  });

  it("uses annulus corner fills for rounded frames", () => {
    const spec: CanvasFrameDashedStrokeSpec = buildCornerAlignedDashedStrokePaths(
      { x: 10, y: 20, width: 300, height: 500, rx: 24, ry: 24 },
      8,
      24,
      18,
    );

    const { fills, strokes } = spec;

    expect(fills).toHaveLength(4);
    expect(strokes).toHaveLength(4);
    expect(fills[0]?.d).toContain("A");
  });
});

describe("buildCanvasFrameLineSpec dashed", () => {
  it("uses corner fills and dashed stroke paths instead of a dashed rect", () => {
    const spec = buildCanvasFrameLineSpec(800, 1200, "dashed", 20, 8, 0, {
      ...DEFAULT_CANVAS_FRAME_PATTERN,
      dashLength: 10,
      gap: 50,
    });

    expect(spec.rects).toHaveLength(0);
    expect(spec.fills).toHaveLength(4);
    expect(spec.paths).toHaveLength(4);
  });
});
