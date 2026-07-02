import { describe, expect, it } from "vitest";

import {
  assertDividerShapeSvgSafe,
  dividerShapeSvgAspectRatio,
  parseDividerShapeSvgViewBox,
  scaleTintedDividerShapeSvg,
  tintDividerShapeSvg,
} from "@/shared/lib/divider-shapes/tint-shape-svg";

describe("tintDividerShapeSvg", () => {
  it("replaces fill and stroke with the given color", () => {
    const svg = '<svg><path fill="#000000" stroke="#111111" /></svg>';
    const tinted = tintDividerShapeSvg(svg, "#ff5500", 100);

    expect(tinted).toContain('fill="#ff5500"');
    expect(tinted).toContain('stroke="#ff5500"');
    expect(tinted).toContain('opacity="1"');
  });

  it("preserves fill=none and stroke=none", () => {
    const svg = '<svg><path fill="none" stroke="none" /></svg>';
    const tinted = tintDividerShapeSvg(svg, "#ff5500", 50);

    expect(tinted).toContain('fill="none"');
    expect(tinted).toContain('stroke="none"');
    expect(tinted).toContain('opacity="0.5"');
  });

  it("rejects unsafe svg content", () => {
    expect(() => assertDividerShapeSvgSafe("<svg><script>alert(1)</script></svg>")).toThrow("Unsafe SVG content");
  });
});

describe("parseDividerShapeSvgViewBox", () => {
  it("reads viewBox from the root svg", () => {
    expect(parseDividerShapeSvgViewBox('<svg viewBox="0 0 1280 640"><path /></svg>')).toBe("0 0 1280 640");
  });

  it("falls back to width and height when viewBox is missing", () => {
    expect(parseDividerShapeSvgViewBox('<svg width="400pt" height="200pt"><path /></svg>')).toBe("0 0 400 200");
  });
});

describe("dividerShapeSvgAspectRatio", () => {
  it("derives width-to-height ratio from viewBox", () => {
    expect(dividerShapeSvgAspectRatio('<svg viewBox="0 0 1000 250"><path /></svg>')).toBe(4);
  });
});

describe("scaleTintedDividerShapeSvg", () => {
  it("fits the shape into the target box without stretching", () => {
    const tinted = '<svg viewBox="0 0 100 25"><path d="M0 0 l100 0 l0 25" fill="#000000" /></svg>';
    const scaled = scaleTintedDividerShapeSvg(tinted, 400, 100);

    expect(scaled).toContain('viewBox="0 -1.5625 100 28.125"');
    expect(scaled).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(scaled).not.toContain('preserveAspectRatio="none"');
    expect(scaled).toContain('width="400"');
    expect(scaled).toContain('height="100"');
    expect(scaled).toContain('fill="#000000"');
  });

  it("can render with relative size for editor previews", () => {
    const tinted = '<svg viewBox="0 0 100 25"><path fill="#000000" /></svg>';
    const scaled = scaleTintedDividerShapeSvg(tinted, 400, 100, 0, 0, { useRelativeSize: true });

    expect(scaled).toContain('width="100%"');
    expect(scaled).toContain('height="100%"');
  });
});
