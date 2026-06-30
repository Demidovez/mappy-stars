import { describe, expect, it } from "vitest";

import {
  buildDividerLineRenderSpec,
  coerceDividerLineStyle,
  DIVIDER_LINE_STYLES,
  dividerLineRenderSpecToSvg,
} from "@/shared/lib/divider-line-style";
import { coerceDividerPattern, DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-pattern";

const FILL_RECT_KIND = "fill-rect";
const STROKE_LINES_KIND = "stroke-lines";

describe("coerceDividerLineStyle", () => {
  it("keeps known styles", () => {
    for (const style of DIVIDER_LINE_STYLES) {
      expect(coerceDividerLineStyle(style)).toBe(style);
    }
  });

  it("falls back to solid for unknown values", () => {
    expect(coerceDividerLineStyle("wavy")).toBe("solid");
    expect(coerceDividerLineStyle(null)).toBe("solid");
  });
});

describe("coerceDividerPattern", () => {
  it("returns defaults for missing values", () => {
    expect(coerceDividerPattern(undefined)).toEqual(DEFAULT_DIVIDER_PATTERN);
  });

  it("clamps out-of-range values", () => {
    expect(coerceDividerPattern({ dashLength: 999, gap: 0 })).toMatchObject({
      dashLength: 40,
      gap: 10,
    });
  });
});

describe("buildDividerLineRenderSpec", () => {
  it("renders rounded solid as filled rect", () => {
    const spec = buildDividerLineRenderSpec("solid", 100, 8);

    expect(spec).toEqual({ kind: FILL_RECT_KIND, w: 100, h: 8, rx: 4 });
  });

  it("scales solid corner radius from pattern", () => {
    const spec = buildDividerLineRenderSpec("solid", 100, 8, { ...DEFAULT_DIVIDER_PATTERN, cornerRadius: 50 });

    expect(spec).toEqual({ kind: FILL_RECT_KIND, w: 100, h: 8, rx: 2 });
  });

  it("renders square solid without corner radius", () => {
    const spec = buildDividerLineRenderSpec("solid-square", 100, 8);

    expect(spec).toEqual({ kind: FILL_RECT_KIND, w: 100, h: 8, rx: 0 });
  });

  it("renders double line as two strokes", () => {
    const spec = buildDividerLineRenderSpec("double", 100, 10);

    expect(spec.kind).toBe(STROKE_LINES_KIND);

    if (spec.kind === STROKE_LINES_KIND) {
      expect(spec.lines).toHaveLength(2);
    }
  });

  it("renders dotted line with round caps and zero-length dashes", () => {
    const spec = buildDividerLineRenderSpec("dotted", 100, 8);

    expect(spec.kind).toBe(STROKE_LINES_KIND);

    if (spec.kind === STROKE_LINES_KIND) {
      expect(spec.lines[0]?.strokeDasharray).toMatch(/^0 /);
      expect(spec.lines[0]?.strokeLinecap).toBe("round");
    }
  });

  it("uses pattern gap for dashed spacing", () => {
    const tight = buildDividerLineRenderSpec("dashed", 100, 8, { ...DEFAULT_DIVIDER_PATTERN, gap: 10 });
    const wide = buildDividerLineRenderSpec("dashed", 100, 8, { ...DEFAULT_DIVIDER_PATTERN, gap: 200 });

    if (tight.kind === STROKE_LINES_KIND && wide.kind === STROKE_LINES_KIND) {
      const tightGap = Number(tight.lines[0]?.strokeDasharray?.split(" ")[1]);
      const wideGap = Number(wide.lines[0]?.strokeDasharray?.split(" ")[1]);

      expect(wideGap).toBeGreaterThan(tightGap);
    }
  });
});

describe("dividerLineRenderSpecToSvg", () => {
  it("includes dash attributes for dashed export", () => {
    const spec = buildDividerLineRenderSpec("dashed", 120, 6);
    const svg = dividerLineRenderSpecToSvg(spec, "#ffffff", 1, 10, 20);

    expect(svg).toContain('stroke="#ffffff"');
    expect(svg).toContain("stroke-dasharray=");
    expect(svg).toContain('x1="13"');
    expect(svg).toContain('y1="23"');
  });
});
