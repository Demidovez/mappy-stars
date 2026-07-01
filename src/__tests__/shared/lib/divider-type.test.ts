import { describe, expect, it } from "vitest";

import { coerceDividerPattern, DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-pattern";
import {
  buildDividerRenderSpec,
  coerceDividerType,
  DIVIDER_TYPES,
  dividerRenderSpecToSvg,
} from "@/shared/lib/divider-type";

const FILL_RECT_KIND = "fill-rect";
const STROKE_LINES_KIND = "stroke-lines";

describe("coerceDividerType", () => {
  it("keeps known types", () => {
    for (const dividerType of DIVIDER_TYPES) {
      expect(coerceDividerType(dividerType)).toBe(dividerType);
    }
  });

  it("falls back to solid for unknown values", () => {
    expect(coerceDividerType("wavy")).toBe("solid");
    expect(coerceDividerType(null)).toBe("solid");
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

describe("buildDividerRenderSpec", () => {
  it("renders rounded solid as filled rect", () => {
    const spec = buildDividerRenderSpec("solid", 100, 8);

    expect(spec).toEqual({ kind: FILL_RECT_KIND, w: 100, h: 8, rx: 4 });
  });

  it("scales solid corner radius from pattern", () => {
    const spec = buildDividerRenderSpec("solid", 100, 8, { ...DEFAULT_DIVIDER_PATTERN, cornerRadius: 50 });

    expect(spec).toEqual({ kind: FILL_RECT_KIND, w: 100, h: 8, rx: 2 });
  });

  it("renders square solid without corner radius", () => {
    const spec = buildDividerRenderSpec("solid-square", 100, 8);

    expect(spec).toEqual({ kind: FILL_RECT_KIND, w: 100, h: 8, rx: 0 });
  });

  it("renders double line as two strokes", () => {
    const spec = buildDividerRenderSpec("double", 100, 10);

    expect(spec.kind).toBe(STROKE_LINES_KIND);

    if (spec.kind === STROKE_LINES_KIND) {
      expect(spec.lines).toHaveLength(2);
    }
  });

  it("renders dotted line with round caps and zero-length dashes", () => {
    const spec = buildDividerRenderSpec("dotted", 100, 8);

    expect(spec.kind).toBe(STROKE_LINES_KIND);

    if (spec.kind === STROKE_LINES_KIND) {
      expect(spec.lines[0]?.strokeDasharray).toMatch(/^0 /);
      expect(spec.lines[0]?.strokeLinecap).toBe("round");
    }
  });

  it("uses pattern gap for dashed spacing", () => {
    const tight = buildDividerRenderSpec("dashed", 100, 8, { ...DEFAULT_DIVIDER_PATTERN, gap: 10 });
    const wide = buildDividerRenderSpec("dashed", 100, 8, { ...DEFAULT_DIVIDER_PATTERN, gap: 200 });

    if (tight.kind === STROKE_LINES_KIND && wide.kind === STROKE_LINES_KIND) {
      const tightGap = Number(tight.lines[0]?.strokeDasharray?.split(" ")[1]);
      const wideGap = Number(wide.lines[0]?.strokeDasharray?.split(" ")[1]);

      expect(wideGap).toBeGreaterThan(tightGap);
    }
  });
});

describe("dividerRenderSpecToSvg", () => {
  it("includes dash attributes for dashed export", () => {
    const spec = buildDividerRenderSpec("dashed", 120, 6);
    const svg = dividerRenderSpecToSvg(spec, "#ffffff", 1, 10, 20);

    expect(svg).toContain('stroke="#ffffff"');
    expect(svg).toContain("stroke-dasharray=");
    expect(svg).toContain('x1="13"');
    expect(svg).toContain('y1="23"');
  });
});
