import { describe, expect, it } from "vitest";

import {
  areBoundsVisibleInViewport,
  clampZoomToFitHudRange,
  computeFitZoom,
  computePanToCenterBoundsInViewport,
} from "@/widgets/editor/canvas-stage/utils/view-math";
import { zoomAroundViewportPivot } from "@/widgets/editor/canvas-stage/utils/view-pivot-math";

describe("zoomAroundViewportPivot", () => {
  it("preserves the poster point under the viewport pivot when zoom changes", () => {
    const next = zoomAroundViewportPivot({
      panX: 10,
      panY: 20,
      pivotX: 50,
      pivotY: 50,
      zoom: 1,
      nextZoom: 2,
      posterWidth: 1000,
      posterHeight: 1000,
    });

    expect(next.zoom).toBe(2);
    expect(next.panX).toBe(-30);
    expect(next.panY).toBe(-10);
  });
});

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

  it("keeps default zoom=1 when it is within HUD range on a capped narrow viewport", () => {
    const fitZoom = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);
    const clamped = clampZoomToFitHudRange(1, viewportWidth, viewportHeight, posterWidth, posterHeight);

    // Display cap shrinks the on-screen poster, so fit zoom is higher than uncapped print size.
    expect(fitZoom).toBeGreaterThan(0.2);
    expect(clamped).toBe(1);
  });
});

describe("clampZoomToFitHudRange for guest users", () => {
  const posterWidth = 3508;
  const posterHeight = 4961;
  const viewportWidth = 300;
  const viewportHeight = 700;

  it("caps zoom at 150% of fit for guests", () => {
    const fitZoom = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);
    const guestMaxZoom = fitZoom * 1.5;
    const clamped = clampZoomToFitHudRange(fitZoom * 3, viewportWidth, viewportHeight, posterWidth, posterHeight, 150);

    expect(clamped).toBeCloseTo(guestMaxZoom);
  });
});

describe("computePanToCenterBoundsInViewport", () => {
  const posterWidth = 800;
  const posterHeight = 600;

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
      posterWidth,
      posterHeight,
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
      posterWidth,
      posterHeight,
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
    posterWidth: 800,
    posterHeight: 600,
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
