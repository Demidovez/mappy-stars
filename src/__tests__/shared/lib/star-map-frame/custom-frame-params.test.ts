import { describe, expect, it } from "vitest";

import { getStarMapCustomFrameParamDefs } from "@/shared/lib/star-map-frame/catalog";
import {
  applyStarMapCustomFrameParams,
  coerceStarMapCustomFrameParams,
  defaultStarMapCustomFrameParams,
  STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS,
  starMapCustomFrameOverflowFraction,
} from "@/shared/lib/star-map-frame/custom-frame-params";

describe("coerceStarMapCustomFrameParams", () => {
  it("returns defaults for missing input", () => {
    expect(coerceStarMapCustomFrameParams(undefined)).toEqual(defaultStarMapCustomFrameParams());
    expect(coerceStarMapCustomFrameParams({})).toEqual({
      starSize: STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.default,
    });
  });

  it("clamps and rounds starSize", () => {
    expect(coerceStarMapCustomFrameParams({ starSize: 10 }).starSize).toBe(50);
    expect(coerceStarMapCustomFrameParams({ starSize: 300 }).starSize).toBe(200);
    expect(coerceStarMapCustomFrameParams({ starSize: 87.6 }).starSize).toBe(88);
    expect(coerceStarMapCustomFrameParams({ starSize: Number.NaN }).starSize).toBe(100);
  });
});

describe("getStarMapCustomFrameParamDefs", () => {
  it("exposes starSize only for Star Wreath", () => {
    expect(getStarMapCustomFrameParamDefs("frame-map-4").map((d) => d.key)).toEqual(["starSize"]);
    expect(getStarMapCustomFrameParamDefs("frame-map-1")).toEqual([]);
    expect(getStarMapCustomFrameParamDefs("unknown")).toEqual([]);
  });
});

describe("applyStarMapCustomFrameParams", () => {
  const fixture = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <g data-star-map-part="star" data-cx="10" data-cy="20"><path d="M0 0"/></g>
  <g data-star-map-part="star" data-cx="80" data-cy="90"><path d="M1 1"/></g>
  <g data-other="keep"><path d="M2 2"/></g>
</svg>
`.trim();

  it("leaves markup unchanged at 100% (no transform)", () => {
    const out = applyStarMapCustomFrameParams(fixture, { starSize: 100 });

    expect(out).toContain('<g data-star-map-part="star" data-cx="10" data-cy="20">');
    expect(out).not.toContain("transform=");
    expect(out).toContain('<g data-other="keep">');
  });

  it("scales each star group around its pivot", () => {
    const out = applyStarMapCustomFrameParams(fixture, { starSize: 150 });

    expect(out).toContain(
      '<g data-star-map-part="star" data-cx="10" data-cy="20" transform="translate(10,20) scale(1.5) translate(-10,-20)">',
    );
    expect(out).toContain(
      '<g data-star-map-part="star" data-cx="80" data-cy="90" transform="translate(80,90) scale(1.5) translate(-80,-90)">',
    );
    expect(out).toContain('<g data-other="keep">');
  });

  it("replaces a previous transform when starSize changes", () => {
    const withTransform = applyStarMapCustomFrameParams(fixture, { starSize: 200 });
    const reset = applyStarMapCustomFrameParams(withTransform, { starSize: 100 });

    expect(reset).not.toContain("transform=");
  });
});

describe("starMapCustomFrameOverflowFraction", () => {
  it("is zero at or below 100% and grows with starSize", () => {
    expect(starMapCustomFrameOverflowFraction({ starSize: 100 })).toBe(0);
    expect(starMapCustomFrameOverflowFraction({ starSize: 50 })).toBe(0);
    expect(starMapCustomFrameOverflowFraction({ starSize: 200 })).toBeCloseTo(0.07, 5);
    expect(starMapCustomFrameOverflowFraction({ starSize: 150 })).toBeCloseTo(0.035, 5);
  });
});
