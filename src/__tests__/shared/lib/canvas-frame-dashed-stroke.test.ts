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

  it("closes each corner's quarter-annulus fill onto its own inner arc, not another corner's", () => {
    // Regression test: the bottom-left fill used to close onto the north-inner point (shared with
    // the top-left corner) instead of its own south-inner point, tracing a huge extra wedge across
    // the frame interior instead of a small rounded-corner patch.
    const { fills } = buildCornerAlignedDashedStrokePaths(
      { x: 10, y: 20, width: 300, height: 500, rx: 24, ry: 24 },
      8,
      24,
      18,
    );

    // buildCornerFills order is [tl, tr, br, bl]; centers are (x+r, y+r), (x+w-r, y+r),
    // (x+w-r, y+h-r), (x+r, y+h-r) with r=24 → outerRadius=28, innerRadius=20.
    expect(fills[0]?.d).toBe("M 6 44 A 28 28 0 0 1 34 16 L 34 24 A 20 20 0 0 0 14 44 Z");
    expect(fills[1]?.d).toBe("M 286 16 A 28 28 0 0 1 314 44 L 306 44 A 20 20 0 0 0 286 24 Z");
    expect(fills[2]?.d).toBe("M 314 496 A 28 28 0 0 1 286 524 L 286 516 A 20 20 0 0 0 306 496 Z");
    expect(fills[3]?.d).toBe("M 34 524 A 28 28 0 0 1 6 496 L 14 496 A 20 20 0 0 0 34 516 Z");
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
