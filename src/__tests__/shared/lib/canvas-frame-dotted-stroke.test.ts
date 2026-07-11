import { describe, expect, it } from "vitest";

import { dottedGapPercentFromSlider, migrateLegacyDottedGapPercent } from "@/shared/lib/canvas-frame-dotted-gap";
import { buildCornerAlignedDottedDots, fitUniformDotSpacing } from "@/shared/lib/canvas-frame-dotted-stroke";

const SHARP_GEOMETRY = { x: 10, y: 20, width: 300, height: 500, rx: 0, ry: 0 };

describe("fitUniformDotSpacing", () => {
  it("fits an integer number of equal intervals along a segment", () => {
    const { intervalCount, spacing } = fitUniformDotSpacing(300, 16);

    expect(intervalCount).toBe(19);
    expect(intervalCount * spacing).toBeCloseTo(300, 5);
  });
});

describe("buildCornerAlignedDottedDots", () => {
  it("places a dot on every sharp corner", () => {
    const dots = buildCornerAlignedDottedDots(SHARP_GEOMETRY, 8, 200);
    const hasCorner = (cx: number, cy: number) => dots.some((dot) => dot.cx === cx && dot.cy === cy);

    expect(hasCorner(10, 20)).toBe(true);
    expect(hasCorner(310, 20)).toBe(true);
    expect(hasCorner(310, 520)).toBe(true);
    expect(hasCorner(10, 520)).toBe(true);
  });

  it("keeps equal spacing between dots on a straight edge", () => {
    const dots = buildCornerAlignedDottedDots(SHARP_GEOMETRY, 8, 200);
    const topDots = dots.filter((dot) => dot.cy === 20).sort((left, right) => left.cx - right.cx);

    const distances = topDots.slice(1).map((dot, index) => {
      const previous = topDots[index];

      return previous ? dot.cx - previous.cx : 0;
    });

    expect(topDots.length).toBeGreaterThan(2);
    expect(new Set(distances.map((distance) => distance.toFixed(5))).size).toBe(1);
  });
});

describe("dotted gap slider mapping", () => {
  it("maps slider 0 to 100% and slider 500 to 600%", () => {
    expect(dottedGapPercentFromSlider(0)).toBe(100);
    expect(dottedGapPercentFromSlider(500)).toBe(600);
    expect(dottedGapPercentFromSlider(100)).toBe(200);
  });

  it("migrates legacy dotted gap percent to slider offset", () => {
    expect(migrateLegacyDottedGapPercent(45)).toBe(0);
    expect(migrateLegacyDottedGapPercent(200)).toBe(100);
    expect(migrateLegacyDottedGapPercent(600)).toBe(500);
  });
});
