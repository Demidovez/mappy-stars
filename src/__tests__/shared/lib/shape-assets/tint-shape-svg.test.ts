import { describe, expect, it } from "vitest";

import {
  parseRenderableViewBoxRect,
  parseShapeSvgSourceSize,
  scaleTintedShapeSvg,
  stripShapeSvgRoot,
  tintShapeSvg,
} from "@/shared/lib/shape-assets/tint-shape-svg";

// The tint/viewBox/aspect-ratio basics are covered through the divider-shapes re-export in
// src/__tests__/shared/lib/divider-shapes/tint-shape-svg.test.ts. This file covers the parts
// that test does not touch.

describe("tintShapeSvg", () => {
  it("replaces an existing root opacity attribute instead of adding a second one", () => {
    const tinted = tintShapeSvg('<svg opacity="0.9"><path fill="#000000" /></svg>', "#ff0000", 40);

    expect(tinted).toContain('opacity="0.4"');
    expect(tinted).not.toContain('opacity="0.9"');
    expect(tinted.match(/\bopacity\s*=/g)).toHaveLength(1);
  });

  it("clamps opacity into the 0..1 range", () => {
    expect(tintShapeSvg('<svg><path fill="#000000" /></svg>', "#ff0000", 150)).toContain('opacity="1"');
    expect(tintShapeSvg('<svg><path fill="#000000" /></svg>', "#ff0000", -50)).toContain('opacity="0"');
  });

  it("tints single-quoted paint attributes and keeps single-quoted none", () => {
    const tinted = tintShapeSvg("<svg><path fill='#000000' stroke='none' /></svg>", "#ff0000", 100);

    expect(tinted).toContain("fill='#ff0000'");
    expect(tinted).toContain("stroke='none'");
  });

  it("rejects inline event handlers", () => {
    expect(() => tintShapeSvg('<svg><path onclick="alert(1)" /></svg>', "#ff0000", 100)).toThrow("Unsafe SVG content");
  });

  it("rejects foreignObject content", () => {
    expect(() => tintShapeSvg("<svg><foreignObject></foreignObject></svg>", "#ff0000", 100)).toThrow(
      "Unsafe SVG content",
    );
  });
});

describe("parseRenderableViewBoxRect", () => {
  it("returns the rect for four finite parts with positive size", () => {
    expect(parseRenderableViewBoxRect([10, -20, 300, 150])).toEqual({ height: 150, width: 300, x: 10, y: -20 });
  });

  it("returns null when the part count is wrong", () => {
    expect(parseRenderableViewBoxRect([])).toBeNull();
    expect(parseRenderableViewBoxRect([0, 0, 100])).toBeNull();
    expect(parseRenderableViewBoxRect([0, 0, 100, 100, 5])).toBeNull();
  });

  it("returns null for non-positive width or height", () => {
    expect(parseRenderableViewBoxRect([0, 0, 0, 100])).toBeNull();
    expect(parseRenderableViewBoxRect([0, 0, 100, -1])).toBeNull();
  });
});

describe("stripShapeSvgRoot", () => {
  it("removes the root svg tag and everything before it", () => {
    const svg =
      '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0" /></svg>';

    expect(stripShapeSvgRoot(svg)).toBe('<path d="M0 0" />');
  });

  it("keeps nested content intact", () => {
    expect(stripShapeSvgRoot('<svg><g><path d="M0 0" /></g></svg>')).toBe('<g><path d="M0 0" /></g>');
  });
});

describe("parseShapeSvgSourceSize", () => {
  it("reads the size from the viewBox", () => {
    expect(parseShapeSvgSourceSize('<svg viewBox="10 20 300 150"><path /></svg>')).toEqual({
      height: 150,
      width: 300,
    });
  });

  it("falls back to width and height attributes when viewBox is missing", () => {
    expect(parseShapeSvgSourceSize('<svg width="200px" height="100px"><path /></svg>')).toEqual({
      height: 100,
      width: 200,
    });
  });

  it("falls back to 400x400 when the viewBox is unrenderable", () => {
    expect(parseShapeSvgSourceSize('<svg viewBox="0 0 0 100"><path /></svg>')).toEqual({ height: 400, width: 400 });
    expect(parseShapeSvgSourceSize('<svg viewBox="0 0 100"><path /></svg>')).toEqual({ height: 400, width: 400 });
  });

  it("uses the 1x1 placeholder viewBox when the root has no size at all", () => {
    expect(parseShapeSvgSourceSize("<svg><path /></svg>")).toEqual({ height: 1, width: 1 });
  });
});

describe("scaleTintedShapeSvg", () => {
  const tinted = '<svg viewBox="0 0 100 25"><path fill="#000000" /></svg>';

  it("stretches to fill the box when preserveAspectRatio is none", () => {
    const scaled = scaleTintedShapeSvg(tinted, 400, 100, 0, 0, { preserveAspectRatio: "none" });

    expect(scaled).toContain('preserveAspectRatio="none"');
  });

  it("defaults to letterboxed scaling with zero offsets", () => {
    const scaled = scaleTintedShapeSvg(tinted, 400, 100);

    expect(scaled).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(scaled).toContain('x="0"');
    expect(scaled).toContain('y="0"');
  });

  it("positions the wrapper at the given offsets", () => {
    const scaled = scaleTintedShapeSvg(tinted, 400, 100, 12, 34);

    expect(scaled).toContain('x="12"');
    expect(scaled).toContain('y="34"');
  });

  it("pads the render viewBox vertically for potrace-style bleed", () => {
    const scaled = scaleTintedShapeSvg(tinted, 400, 100);

    // padY = 25 * 0.0625 = 1.5625, applied above and below.
    expect(scaled).toContain('viewBox="0 -1.5625 100 28.125"');
  });

  it("keeps a non-renderable viewBox unchanged instead of padding it", () => {
    const scaled = scaleTintedShapeSvg('<svg viewBox="0 0 0 100"><path /></svg>', 400, 100);

    expect(scaled).toContain('viewBox="0 0 0 100"');
  });
});
