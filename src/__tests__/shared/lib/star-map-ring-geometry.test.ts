import { describe, expect, it } from "vitest";

import {
  sortStarMapRingsForDraw,
  starMapRingLineDash,
  starMapRingSelectionPadPoster,
  starMapRingStrokeCenterRadius,
  starMapRingSvgViewBoxString,
} from "@/shared/lib/star-map-ring-geometry";

import type { StarMapRingFrame } from "@/shared/api/types";

const mockFrame = (overrides: Partial<StarMapRingFrame> = {}): StarMapRingFrame => ({
  id: "ring-1",
  name: "Ring 1",
  color: "#ff0000",
  inset: 10,
  strokeWidth: 2,
  lineStyle: "solid",
  ...overrides,
});

describe("starMapRingSvgViewBoxString", () => {
  it("returns square viewBox for circle layout", () => {
    const result = starMapRingSvgViewBoxString("circle", 600, 400, 400, []);

    expect(result).toBe("0 0 400 400");
  });

  it("returns rect viewBox for rect layout", () => {
    const result = starMapRingSvgViewBoxString("rect", 600, 400, 400, []);

    expect(result).toBe("0 0 600 400");
  });
});

describe("starMapRingStrokeCenterRadius", () => {
  it("computes radius accounting for inset and stroke width", () => {
    // R0 = min(600,400)/2 = 200
    // result = 200 - 10 - 2/2 = 189
    expect(starMapRingStrokeCenterRadius(600, 400, 10, 2)).toBe(189);
  });
});

describe("starMapRingLineDash", () => {
  it("returns empty for solid style", () => {
    expect(starMapRingLineDash("solid", 2)).toEqual({});
  });

  it("returns dash array for dashed style", () => {
    const result = starMapRingLineDash("dashed", 2);

    expect(result.strokeDasharray).toBe("6 4");
    expect(result.strokeLinecap).toBe("butt");
  });

  it("returns dash array for dotted style", () => {
    const result = starMapRingLineDash("dotted", 2);

    expect(result.strokeDasharray).toBe("0 4");
    expect(result.strokeLinecap).toBe("round");
  });
});

describe("starMapRingSelectionPadPoster", () => {
  it("returns zero pad for no frames", () => {
    expect(starMapRingSelectionPadPoster(600, 400, [])).toEqual({ padX: 0, padY: 0 });
  });

  it("computes padding for inscribed rings", () => {
    const frames = [mockFrame({ inset: 10, strokeWidth: 6 })];
    const result = starMapRingSelectionPadPoster(600, 400, frames);

    expect(result.padX).toBeGreaterThanOrEqual(0);
    expect(result.padY).toBeGreaterThanOrEqual(0);
  });
});

describe("sortStarMapRingsForDraw", () => {
  it("sorts rings from outer to inner", () => {
    const outer = mockFrame({ id: "outer", inset: 5 });
    const inner = mockFrame({ id: "inner", inset: 50 });
    const sorted = sortStarMapRingsForDraw(600, 400, [inner, outer]);

    expect(sorted[0]?.id).toBe("outer");
    expect(sorted[1]?.id).toBe("inner");
  });
});
