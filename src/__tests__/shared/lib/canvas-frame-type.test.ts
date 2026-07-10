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

  it("repeats edge bands instead of stretching them when tileMode is 'tile'", () => {
    const tinted = tintShapeSvg(MOCK_FRAME_SVG, "#ff0000", 100);

    const options = {
      posterW: 800,
      posterH: 1200,
      inset: 30,
      frameThickness: 40,
      slice: { top: 100, right: 100, bottom: 100, left: 100 },
      sourceSize: { width: 400, height: 400 },
    } as const;

    const stretched = buildCanvasFrameNineSliceMarkup(tinted, { ...options, tileMode: "stretch" });
    const tiled = buildCanvasFrameNineSliceMarkup(tinted, { ...options, tileMode: "tile" });
    const stretchedCount = stretched.match(/<svg\b/g)?.length ?? 0;
    const tiledCount = tiled.match(/<svg\b/g)?.length ?? 0;

    // Stretch keeps one fragment per region: 4 corners + 4 edges + wrapper.
    expect(stretchedCount).toBe(9);
    // Tile keeps corners single but repeats each edge; the count is derived from the natural tile size.
    // scale = 40 / 100 = 0.4; natural horizontal/vertical tile = (400 - 200) * 0.4 = 80px.
    // top/bottom edges span 660px -> round(660/80) = 8 tiles each; left/right span 1060px -> 13 tiles each.
    // wrapper(1) + corners(4) + top(8) + bottom(8) + left(13) + right(13) = 47.
    expect(tiledCount).toBe(47);
    expect(tiledCount).toBeGreaterThan(stretchedCount);
  });

  it("keeps 'tile-mirror' tiles at natural size and absorbs the leftover in a centre pair", () => {
    const tinted = tintShapeSvg(MOCK_FRAME_SVG, "#ff0000", 100);

    const options = {
      posterW: 800,
      posterH: 1200,
      inset: 30,
      frameThickness: 40,
      slice: { top: 100, right: 100, bottom: 100, left: 100 },
      sourceSize: { width: 400, height: 400 },
    } as const;

    const tiled = buildCanvasFrameNineSliceMarkup(tinted, { ...options, tileMode: "tile" });
    const mirrored = buildCanvasFrameNineSliceMarkup(tinted, { ...options, tileMode: "tile-mirror" });

    // Flipped pieces only exist in mirror mode.
    expect(tiled).not.toContain("scale(-1 1)");
    expect(mirrored).toContain("scale(-1 1)");
    expect(mirrored).toContain("scale(1 -1)");

    // Plain tile: near-natural tiles stretched to divide the span evenly.
    // natural tile = (400 - 200) * (40 / 100) = 80px; top/bottom span 660 -> 8 tiles, left/right 1060 -> 13.
    // wrapper(1) + corners(4) + 8 + 8 + 13 + 13 = 47.
    expect(tiled.match(/<svg\b/g)?.length).toBe(47);

    // Mirror: the largest ODD number of NATURAL-size tiles (both strip ends must stay unflipped to
    // match the corners), plus a small mirrored pair absorbing the remainder in the centre.
    // top/bottom: 7 tiles + pair(2); left/right: 13 tiles + pair(2).
    // wrapper(1) + corners(4) + 9 + 9 + 15 + 15 = 53.
    expect(mirrored.match(/<svg\b/g)?.length).toBe(53);

    // Full mirrored tiles keep their exact natural 80px span — no stretching.
    expect(mirrored).toContain('width="80"');
  });

  it("does not run away tiling when the source has no center band to repeat", () => {
    const tinted = tintShapeSvg(MOCK_FRAME_SVG, "#ff0000", 100);

    const markup = buildCanvasFrameNineSliceMarkup(tinted, {
      posterW: 800,
      posterH: 800,
      inset: 0,
      frameThickness: 40,
      // slice covers the whole source on every side: the center band width/height is 0.
      slice: { top: 200, right: 200, bottom: 200, left: 200 },
      sourceSize: { width: 400, height: 400 },
      tileMode: "tile",
    });

    // Edge bands are empty (zero-width/height source view), so only the 4 corners + wrapper remain.
    expect(markup.match(/<svg\b/g)?.length).toBe(5);
  });
});
