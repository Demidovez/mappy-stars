import { describe, expect, it } from "vitest";

import { buildFrameShapeSvg } from "@/shared/lib/frame-shape/build-frame-shape-svg";

import type { FrameShapeSlice } from "@/shared/lib/frame-shape/catalog";

const RAW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><rect x="10" y="10" width="80" height="120" fill="#000000"/></svg>`;

const SLICE: FrameShapeSlice = {
  corner: { x: 20, y: 20 },
  edgeX: { start: 30, length: 30 },
  edgeY: { start: 40, length: 30 },
};

function build(overrides: Partial<Parameters<typeof buildFrameShapeSvg>[0]> = {}): string {
  return buildFrameShapeSvg({
    rawSvg: RAW_SVG,
    slice: SLICE,
    posterWidth: 400,
    posterHeight: 600,
    inset: 0,
    color: "#3366cc",
    opacityPercent: 100,
    ...overrides,
  });
}

describe("buildFrameShapeSvg (9-slice)", () => {
  it("renders four corner windows at a uniform scale derived from the smaller poster dimension", () => {
    const svg = build();

    // s = min(400, 600) / min(100, 140) = 4 → corners are 80×80 poster px.
    expect(svg).toContain('<svg x="0" y="0" width="80" height="80" viewBox="0 0 20 20"');
    expect(svg).toContain('<svg x="320" y="0" width="80" height="80" viewBox="80 0 20 20"');
    expect(svg).toContain('<svg x="0" y="520" width="80" height="80" viewBox="0 120 20 20"');
    expect(svg).toContain('<svg x="320" y="520" width="80" height="80" viewBox="80 120 20 20"');
  });

  it("tiles edges with an integer tile count, expanded by the anti-seam bleed", () => {
    const svg = build();

    // Horizontal span = 400 − 2·80 = 240; tile target 4·30 = 120 → N = 2 tiles of 120, each
    // bled by 2 poster px (0.005·400) per side ⇒ 0.5 source units per side on the window.
    expect(svg).toContain('<svg x="78" y="0" width="124" height="80" viewBox="29.5 0 31 20"');
    expect(svg).toContain('<svg x="198" y="0" width="124" height="80" viewBox="29.5 0 31 20"');
    // Bottom edge reuses the same x-tiling at the bottom band.
    expect(svg).toContain('<svg x="78" y="520" width="124" height="80" viewBox="29.5 120 31 20"');
    // Vertical span = 600 − 2·80 = 440; tile target 120 → N = 4 tiles of 110 (+2px bleed per side).
    expect(svg).toContain('<svg x="0" y="78" width="80" height="114"');
    expect(svg).toContain('<svg x="0" y="188" width="80" height="114"');
    expect(svg).toContain('<svg x="0" y="408" width="80" height="114"');
  });

  it("references a single defs copy of the artwork from every window", () => {
    const svg = build();

    expect(svg.match(/<defs>/g)).toHaveLength(1);
    expect(svg.match(/<rect /g)).toHaveLength(1);
    expect(svg.match(/<use /g)?.length ?? 0).toBeGreaterThanOrEqual(8);
  });

  it("clamps the corner scale so corners meet without overlapping, and emits no tiles for a zero span", () => {
    const tallCorners: FrameShapeSlice = { ...SLICE, corner: { x: 20, y: 60 } };
    const svg = build({ slice: tallCorners, posterWidth: 400, posterHeight: 120 });

    // s0 = 120/100 = 1.2 but the y-clamp 120/(2·60) = 1 wins → corners are 20×60 and exactly
    // meet vertically; the vertical span is zero, so no left/right edge tiles are emitted.
    expect(svg).toContain('<svg x="0" y="0" width="20" height="60"');
    expect(svg).toContain('<svg x="380" y="60" width="20" height="60"');
    expect(svg).not.toContain(`viewBox="0 ${tallCorners.edgeY.start} `);
  });

  it("shrinks the placement box by inset", () => {
    const svg = build({ inset: 20 });

    // Placement rect starts at (20, 20); corner scale still driven by min dimension (360/100 = 3.6).
    expect(svg).toContain('<svg x="20" y="20" width="72" height="72"');
  });

  it("applies opacity once, on the group wrapping all windows", () => {
    const svg = build({ opacityPercent: 50 });

    expect(svg.match(/opacity="0\.5"/g)).toHaveLength(1);
  });

  it("does not rotate anything", () => {
    expect(build()).not.toContain("rotate(");
    expect(build({ posterWidth: 600, posterHeight: 400 })).not.toContain("rotate(");
  });

  it("caps tile count per edge on an extreme poster aspect ratio instead of emitting thousands of windows", () => {
    const svg = build({ posterWidth: 16000, posterHeight: 100 });

    // Without a cap, spanX/(s*edgeX.length) alone would round to well over 1000 tiles here.
    // Each tile emits 2 windows (top + bottom band); the cap is 512 tiles per edge.
    expect(svg.match(/<use /g)?.length ?? 0).toBeLessThanOrEqual(2 * 512 + 8);
  });

  it("returns an empty, valid SVG instead of malformed markup for a degenerate poster size", () => {
    expect(build({ posterWidth: Number.NaN })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" viewBox="0 0 0 0"></svg>',
    );
    expect(build({ posterWidth: 0 })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" viewBox="0 0 0 0"></svg>',
    );
    expect(build({ posterHeight: -10 })).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" viewBox="0 0 0 0"></svg>',
    );
  });

  it("derives distinct defs ids for different artwork with the same tint", () => {
    const other = build({
      rawSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><circle cx="50" cy="70" r="40" fill="#000000"/></svg>`,
    });

    const idOf = (svg: string) => svg.match(/<g id="([^"]+)"/)?.[1];

    expect(idOf(build())).toBeTruthy();
    expect(idOf(build())).not.toBe(idOf(other));
  });
});
