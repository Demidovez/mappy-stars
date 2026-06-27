import { describe, expect, it } from "vitest";

import {
  areBoundsVisibleInViewport,
  clampZoomToFitHudRange,
  computeFitZoom,
  computePanToCenterBoundsInViewport,
} from "@/widgets/editor/canvas-stage/utils/view-math";

describe("initial fit zoom on narrow viewport", () => {
  const posterWidth = 3508;
  const posterHeight = 4961;
  const viewportWidth = 300;
  const viewportHeight = 700;

  it("leaves fit zoom unchanged when clamp runs after tryFit", () => {
    const fitZoom = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);
    const clamped = clampZoomToFitHudRange(fitZoom, viewportWidth, viewportHeight, posterWidth, posterHeight);

    expect(clamped).toBeCloseTo(fitZoom);
  });

  it("would clamp stale default zoom=1 to HUD max on a narrow viewport", () => {
    const fitZoom = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);
    const clamped = clampZoomToFitHudRange(1, viewportWidth, viewportHeight, posterWidth, posterHeight);

    expect(fitZoom).toBeLessThan(0.2);
    expect(clamped).toBeCloseTo(fitZoom * 10);
    expect(clamped).toBeGreaterThan(fitZoom);
  });
});

describe("computePanToCenterBoundsInViewport", () => {
  it("centers poster-space bounds in the viewport at the current zoom", () => {
    const next = computePanToCenterBoundsInViewport({
      boundsBottom: 150,
      boundsLeft: 100,
      boundsRight: 150,
      boundsTop: 100,
      panX: 0,
      panY: 0,
      viewportHeight: 600,
      viewportWidth: 800,
      zoom: 1,
    });

    expect(next.panX).toBe(275);
    expect(next.panY).toBe(175);
  });

  it("preserves zoom and adjusts pan relative to the current offset", () => {
    const next = computePanToCenterBoundsInViewport({
      boundsBottom: 40,
      boundsLeft: 10,
      boundsRight: 30,
      boundsTop: 10,
      panX: 50,
      panY: 80,
      viewportHeight: 400,
      viewportWidth: 400,
      zoom: 2,
    });

    expect(next.panX).toBe(160);
    expect(next.panY).toBe(150);
  });
});

describe("areBoundsVisibleInViewport", () => {
  const baseArgs = {
    boundsBottom: 150,
    boundsLeft: 100,
    boundsRight: 150,
    boundsTop: 100,
    panX: 0,
    panY: 0,
    viewportHeight: 600,
    viewportWidth: 800,
    zoom: 1,
  };

  it("returns true when bounds intersect the viewport", () => {
    expect(areBoundsVisibleInViewport(baseArgs)).toBe(true);
  });

  it("returns false when bounds are entirely off-screen", () => {
    expect(
      areBoundsVisibleInViewport({
        ...baseArgs,
        boundsBottom: 90,
        boundsLeft: 100,
        boundsRight: 150,
        boundsTop: 50,
        panX: 0,
        panY: -200,
      }),
    ).toBe(false);
  });

  it("returns true when only part of the bounds is visible", () => {
    expect(
      areBoundsVisibleInViewport({
        ...baseArgs,
        panX: -130,
        panY: 0,
      }),
    ).toBe(true);
  });
});
