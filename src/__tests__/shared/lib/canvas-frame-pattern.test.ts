import { describe, expect, it } from "vitest";

import {
  CANVAS_FRAME_PATTERN_FIELD_LIMITS,
  canvasFrameDottedGapPercent,
  canvasFrameDottedGapSliderValue,
  type CanvasFramePattern,
  coerceCanvasFramePattern,
  DEFAULT_CANVAS_FRAME_PATTERN,
  normalizeDottedCanvasFramePattern,
} from "@/shared/lib/canvas-frame-pattern";

function makePattern(overrides: Partial<CanvasFramePattern>): CanvasFramePattern {
  return { ...DEFAULT_CANVAS_FRAME_PATTERN, ...overrides };
}

describe("canvasFrameDottedGapSliderValue", () => {
  it("returns the clamped slider value when gap is already an offset", () => {
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: 250, gapOffset: true }))).toBe(250);
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: 700, gapOffset: true }))).toBe(500);
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: -10, gapOffset: true }))).toBe(0);
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: 249.6, gapOffset: true }))).toBe(250);
  });

  it("migrates a legacy percent gap to a slider offset", () => {
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: 145, gapOffset: false }))).toBe(45);
    // Legacy percents below 100% clamp to slider 0 (= 100% spacing).
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: 45, gapOffset: false }))).toBe(0);
    expect(canvasFrameDottedGapSliderValue(makePattern({ gap: 900, gapOffset: false }))).toBe(500);
  });
});

describe("canvasFrameDottedGapPercent", () => {
  it("maps the slider offset back to a spacing percent", () => {
    expect(canvasFrameDottedGapPercent(makePattern({ gap: 45, gapOffset: true }))).toBe(145);
    expect(canvasFrameDottedGapPercent(makePattern({ gap: 0, gapOffset: true }))).toBe(100);
  });

  it("keeps legacy percents stable through migration", () => {
    expect(canvasFrameDottedGapPercent(makePattern({ gap: 145, gapOffset: false }))).toBe(145);
    // Legacy values below the 100% floor land on the floor.
    expect(canvasFrameDottedGapPercent(makePattern({ gap: 45, gapOffset: false }))).toBe(100);
  });
});

describe("normalizeDottedCanvasFramePattern", () => {
  it("converts a legacy percent pattern to a slider-offset pattern", () => {
    const legacy = makePattern({ gap: 145, gapOffset: false });

    expect(normalizeDottedCanvasFramePattern(legacy)).toEqual(makePattern({ gap: 45, gapOffset: true }));
  });

  it("is idempotent for already normalized patterns", () => {
    const normalized = normalizeDottedCanvasFramePattern(makePattern({ gap: 145, gapOffset: false }));

    expect(normalizeDottedCanvasFramePattern(normalized)).toEqual(normalized);
  });

  it("preserves unrelated pattern fields", () => {
    const legacy = makePattern({
      dashLength: 12,
      dotSize: 60,
      gap: 200,
      gapOffset: false,
      lineGap: 50,
      lineWeight: 40,
    });

    const normalized = normalizeDottedCanvasFramePattern(legacy);

    expect(normalized.dashLength).toBe(12);
    expect(normalized.dotSize).toBe(60);
    expect(normalized.lineGap).toBe(50);
    expect(normalized.lineWeight).toBe(40);
  });
});

describe("coerceCanvasFramePattern", () => {
  it("falls back to defaults for non-object input", () => {
    expect(coerceCanvasFramePattern(null)).toEqual(DEFAULT_CANVAS_FRAME_PATTERN);
    expect(coerceCanvasFramePattern(undefined)).toEqual(DEFAULT_CANVAS_FRAME_PATTERN);
    expect(coerceCanvasFramePattern("dotted")).toEqual(DEFAULT_CANVAS_FRAME_PATTERN);
  });

  it("round-trips the default pattern unchanged", () => {
    expect(coerceCanvasFramePattern(DEFAULT_CANVAS_FRAME_PATTERN)).toEqual(DEFAULT_CANVAS_FRAME_PATTERN);
  });

  it("clamps out-of-range values and rounds fractions", () => {
    const coerced = coerceCanvasFramePattern({
      dashLength: 100,
      dotSize: 0,
      gap: -5,
      lineGap: 250,
      lineWeight: 44.6,
    });

    expect(coerced.dashLength).toBe(CANVAS_FRAME_PATTERN_FIELD_LIMITS.dashLength.max);
    expect(coerced.dotSize).toBe(CANVAS_FRAME_PATTERN_FIELD_LIMITS.dotSize.min);
    expect(coerced.gap).toBe(CANVAS_FRAME_PATTERN_FIELD_LIMITS.gap.min);
    expect(coerced.lineGap).toBe(CANVAS_FRAME_PATTERN_FIELD_LIMITS.lineGap.max);
    expect(coerced.lineWeight).toBe(45);
  });

  it("replaces non-numeric field values with defaults", () => {
    const coerced = coerceCanvasFramePattern({ dashLength: "12", dotSize: Number.NaN, gap: Infinity });

    expect(coerced.dashLength).toBe(DEFAULT_CANVAS_FRAME_PATTERN.dashLength);
    expect(coerced.dotSize).toBe(DEFAULT_CANVAS_FRAME_PATTERN.dotSize);
    expect(coerced.gap).toBe(DEFAULT_CANVAS_FRAME_PATTERN.gap);
  });

  it("only accepts a literal true for gapOffset", () => {
    expect(coerceCanvasFramePattern({ gapOffset: true }).gapOffset).toBe(true);
    expect(coerceCanvasFramePattern({ gapOffset: "true" }).gapOffset).toBe(false);
    expect(coerceCanvasFramePattern({ gapOffset: 1 }).gapOffset).toBe(false);
    expect(coerceCanvasFramePattern({}).gapOffset).toBe(false);
  });
});
