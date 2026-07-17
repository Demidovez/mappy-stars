import { describe, expect, it } from "vitest";

import { buildCanvasFrameLineSpec } from "@/shared/lib/canvas-frame-type";
import {
  buildStarMapCustomFrameSvg,
  expandStarMapCustomFrameLayout,
  starMapCustomFrameTargetBox,
} from "@/shared/lib/star-map-frame/build-star-map-frame-custom-svg";
import {
  buildStarMapFrameLineSpec,
  starMapFrameOutset,
  type StarMapFrameRenderSpec,
  starMapFrameSpecToSvg,
} from "@/shared/lib/star-map-frame/build-star-map-frame-spec";
import { coerceStarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";

function frameOf(partial: Record<string, unknown>) {
  return coerceStarMapFrameConfig(partial, { fallbackColor: "#FFFFFF", mapWidth: 600 });
}

function asCircleSpec(spec: null | StarMapFrameRenderSpec) {
  if (spec?.kind !== "circle") {
    throw new Error("expected circle spec");
  }

  return spec;
}

function firstOf<T>(items: readonly T[]): T {
  const first = items[0];

  if (first === undefined) {
    throw new Error("expected a non-empty list");
  }

  return first;
}

describe("buildStarMapFrameLineSpec", () => {
  it("returns null for none and custom types", () => {
    expect(buildStarMapFrameLineSpec(600, 600, "circle", frameOf({ type: "none" }))).toBeNull();
    expect(buildStarMapFrameLineSpec(600, 600, "circle", frameOf({ type: "custom" }))).toBeNull();
  });

  it("zero offset puts the ring's inner edge flush against the map edge", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 10, offset: 0 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));

    expect(spec.circles).toHaveLength(1);
    // Centerline at map radius + sw/2 → inner stroke edge exactly at the 300px map edge.
    expect(firstOf(spec.circles)).toMatchObject({ cx: 300, cy: 300, r: 300 + 5, strokeWidth: 10 });
  });

  it("positive offset moves the ring away from the map", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 10, offset: 20 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));

    expect(firstOf(spec.circles)).toMatchObject({ cx: 300, cy: 300, r: 300 + 20 + 5 });
  });

  it("uses the centered min-side square for circle in a non-square element", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 10, offset: 0 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(800, 600, "circle", frame));

    expect(firstOf(spec.circles)).toMatchObject({ cx: 400, cy: 300, r: 300 + 5 });
  });

  it("dashed circle closes with an integer number of dash periods", () => {
    const frame = frameOf({ type: "dashed", strokeWidth: 8, offset: 0, pattern: { dashLength: 8, gap: 45 } });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));
    const circle = firstOf(spec.circles);
    const [dash = 0, gap = 0] = (circle.strokeDasharray ?? "").split(" ").map(Number);
    const circumference = 2 * Math.PI * circle.r;
    const periods = circumference / (dash + gap);

    expect(periods).toBeCloseTo(Math.round(periods), 6);
  });

  it("dotted circle distributes dots evenly with the dot diameter = stroke width", () => {
    const frame = frameOf({ type: "dotted", strokeWidth: 10, offset: 0 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));

    expect(spec.circles).toHaveLength(0);
    expect(spec.dots.length).toBeGreaterThan(4);
    expect(firstOf(spec.dots).r).toBe(5);

    const r = 300 + 5;

    for (const dot of spec.dots) {
      const dist = Math.hypot(dot.cx - 300, dot.cy - 300);

      expect(dist).toBeCloseTo(r, 6);
    }
  });

  it("double circle emits two concentric rings", () => {
    const frame = frameOf({ type: "double", strokeWidth: 12, offset: 0 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));
    const [outer, inner] = spec.circles;

    expect(spec.circles).toHaveLength(2);
    expect(outer?.r ?? 0).toBeGreaterThan(inner?.r ?? 0);
    expect(outer?.strokeWidth).toBe(inner?.strokeWidth);
  });

  it("returns an empty circle spec when a deep inward offset leaves no radius", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 10, offset: -500 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));

    expect(spec.circles).toHaveLength(0);
  });

  it("negative offset shifts the circle ring inward over the map", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 10, offset: -30 });
    const spec = asCircleSpec(buildStarMapFrameLineSpec(600, 600, "circle", frame));

    // Inner stroke edge at 300 - 30 = 270 — 30px inside the map edge.
    expect(firstOf(spec.circles).r).toBe(300 - 30 + 5);
    expect(starMapFrameOutset(frame)).toBe(0);
  });

  it("rect zero offset builds on an expanded box so the frame sits just outside the map", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 6, offset: 0 });
    const spec = buildStarMapFrameLineSpec(500, 400, "rect", frame);

    if (spec?.kind !== "rect") {
      throw new Error("expected rect spec");
    }

    // Inner edge flush with the box → the whole 6px band sits outside (pad = thickness).
    expect(spec.spec).toEqual(buildCanvasFrameLineSpec(512, 412, "solid", 0, 6, 0, frame.pattern));
    expect(spec.translate).toEqual({ x: -6, y: -6 });
  });

  it("rect negative offset converts to an inward canvas-frame inset", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 6, offset: -20 });
    const spec = buildStarMapFrameLineSpec(500, 400, "rect", frame);

    if (spec?.kind !== "rect") {
      throw new Error("expected rect spec");
    }

    // Inner edge 20px inside → outer edge 14px inside the box, i.e. canvas inset 14. No padding.
    expect(spec.spec).toEqual(buildCanvasFrameLineSpec(500, 400, "solid", 14, 6, 0, frame.pattern));
    expect(spec.translate).toBeUndefined();
  });

  it("rect positive offset expands the box and shifts back into element space", () => {
    const frame = frameOf({ type: "solid", strokeWidth: 6, offset: 14 });
    const spec = buildStarMapFrameLineSpec(500, 400, "rect", frame);

    if (spec?.kind !== "rect") {
      throw new Error("expected rect spec");
    }

    expect(spec.spec).toEqual(buildCanvasFrameLineSpec(540, 440, "solid", 0, 6, 0, frame.pattern));
    expect(spec.translate).toEqual({ x: -20, y: -20 });

    const svg = starMapFrameSpecToSvg(spec, "#FFFFFF", 1);

    expect(svg).toContain('<g transform="translate(-20 -20)">');
  });

  it("outset covers the frame band and is zero for deep inward offsets and none-type frames", () => {
    // Default stroke width for mapWidth 600 is 6px; the band always extends offset + thickness.
    expect(starMapFrameOutset(frameOf({ type: "solid", offset: 15 }))).toBe(21);
    expect(starMapFrameOutset(frameOf({ type: "solid", offset: 0 }))).toBe(6);
    expect(starMapFrameOutset(frameOf({ type: "solid", offset: -10 }))).toBe(0);
    expect(starMapFrameOutset(frameOf({ type: "none", offset: 15 }))).toBe(0);

    // Without element size, custom outset falls back to the outward offset only.
    expect(starMapFrameOutset(frameOf({ type: "custom", offset: 25 }))).toBe(25);
    expect(starMapFrameOutset(frameOf({ type: "custom", offset: -25 }))).toBe(0);

    // Bold Brush (default custom): holeFraction 0.856 → ring band past the map at offset 0.
    const boldBrush = frameOf({ type: "custom", offset: 0 });

    expect(starMapFrameOutset(boldBrush, 600, 600)).toBeCloseTo(600 / 0.856 / 2 - 300, 5);

    // Enlarged Star Wreath tips need outset beyond the hole-aligned ring (requires element size).
    const enlarged = frameOf({
      type: "custom",
      offset: 0,
      custom: { builtinId: "frame-map-4", params: { starSize: 200 } },
    });

    expect(starMapFrameOutset(enlarged)).toBe(0);
    expect(starMapFrameOutset(enlarged, 600, 600)).toBeCloseTo((600 / 0.809 / 2) * (1 + 2 * 0.07) - 300, 5);
  });
});

describe("starMapFrameSpecToSvg", () => {
  it("emits circle strokes and dots", () => {
    const solid = asCircleSpec(
      buildStarMapFrameLineSpec(600, 600, "circle", frameOf({ type: "solid", strokeWidth: 10 })),
    );

    const svg = starMapFrameSpecToSvg(solid, "#ABCDEF", 0.5);

    expect(svg).toContain('stroke="#ABCDEF"');
    expect(svg).toContain('opacity="0.5"');
    expect(svg).toContain("<circle");
  });
});

describe("expandStarMapCustomFrameLayout", () => {
  it("pads viewBox and box equally so content scale is preserved", () => {
    const layout = expandStarMapCustomFrameLayout({ x: 0, y: 0, width: 100, height: 100 }, "0 0 1000 1000", 0.1);

    expect(layout.viewBox).toBe("-100 -100 1200 1200");
    expect(layout.box).toEqual({ x: -10, y: -10, width: 120, height: 120 });
  });

  it("is a no-op at zero overflow", () => {
    const box = { x: 1, y: 2, width: 3, height: 4 };

    expect(expandStarMapCustomFrameLayout(box, "0 0 10 10", 0)).toEqual({ box, viewBox: "0 0 10 10" });
  });
});

describe("starMapCustomFrameTargetBox", () => {
  it("zero offset with holeFraction 1 aligns the artwork box with the map box", () => {
    expect(starMapCustomFrameTargetBox(800, 600, "circle", 0)).toEqual({ x: 100, y: 0, width: 600, height: 600 });
    expect(starMapCustomFrameTargetBox(500, 400, "rect", 0)).toEqual({ x: 0, y: 0, width: 500, height: 400 });
  });

  it("zero offset expands by 1/holeFraction so the hole sits on the map edge", () => {
    // Bold Brush holeFraction ≈ 0.856 → target side = mapSide / 0.856.
    expect(starMapCustomFrameTargetBox(600, 600, "circle", 0, 0.856)).toEqual({
      x: (600 - 600 / 0.856) / 2,
      y: (600 - 600 / 0.856) / 2,
      width: 600 / 0.856,
      height: 600 / 0.856,
    });
  });

  it("positive offset grows the hole past the map, then scales by 1/holeFraction", () => {
    expect(starMapCustomFrameTargetBox(800, 600, "circle", 10)).toEqual({ x: 90, y: -10, width: 620, height: 620 });
    expect(starMapCustomFrameTargetBox(500, 400, "rect", 25)).toEqual({ x: -25, y: -25, width: 550, height: 450 });
    expect(starMapCustomFrameTargetBox(600, 600, "circle", 20, 0.8)).toEqual({
      x: (600 - 640 / 0.8) / 2,
      y: (600 - 640 / 0.8) / 2,
      width: 640 / 0.8,
      height: 640 / 0.8,
    });
  });

  it("negative offset shrinks the hole inward and nulls when there is no room", () => {
    expect(starMapCustomFrameTargetBox(600, 600, "circle", -50)).toEqual({ x: 50, y: 50, width: 500, height: 500 });
    expect(starMapCustomFrameTargetBox(500, 400, "rect", -10)).toEqual({ x: 10, y: 10, width: 480, height: 380 });
    expect(starMapCustomFrameTargetBox(100, 100, "circle", -60)).toBeNull();
    expect(starMapCustomFrameTargetBox(100, 100, "circle", -60, 0.856)).toBeNull();
  });
});

describe("buildStarMapCustomFrameSvg", () => {
  const rawSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="#000000"><path d="M0 0h100v100H0z"/></g></svg>';

  it("tints, scales into the target box, and applies opacity on the wrapper", () => {
    const svg = buildStarMapCustomFrameSvg({
      rawSvg,
      color: "#FF0000",
      opacityPercent: 40,
      x: 10,
      y: 20,
      width: 200,
      height: 200,
    });

    expect(svg).toContain('fill="#FF0000"');
    expect(svg).toContain('x="10"');
    expect(svg).toContain('y="20"');
    expect(svg).toContain('viewBox="0 0 100 100"');
    expect(svg).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(svg).toContain('opacity="0.4"');
  });
});
