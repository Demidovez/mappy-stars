import { describe, expect, it } from "vitest";

import {
  computeDisplayScale,
  computeEffectiveScale,
  computeEffectiveScaleForPoster,
  PREVIEW_MAX_EDGE_PX,
} from "@/widgets/editor/canvas-stage/utils/display-scale";
import {
  clientToPoster,
  computeFitFromViewportRect,
  computeFitZoom,
} from "@/widgets/editor/canvas-stage/utils/view-math";

describe("computeDisplayScale", () => {
  it("caps A3 poster long edge to PREVIEW_MAX_EDGE_PX", () => {
    const scale = computeDisplayScale(3508, 4961);

    expect(scale).toBeCloseTo(PREVIEW_MAX_EDGE_PX / 4961, 5);
    expect(4961 * scale).toBeLessThanOrEqual(PREVIEW_MAX_EDGE_PX);
  });

  it("returns 1 for small posters", () => {
    expect(computeDisplayScale(800, 600)).toBe(1);
  });
});

describe("computeEffectiveScale", () => {
  it("multiplies user zoom by display scale", () => {
    const displayScale = 0.24;

    expect(computeEffectiveScale(2, displayScale)).toBeCloseTo(0.48, 5);
  });
});

describe("computeFitZoom with display cap", () => {
  it("fits capped display size in viewport", () => {
    const posterWidth = 3508;
    const posterHeight = 4961;
    const displayScale = computeDisplayScale(posterWidth, posterHeight);
    const fitZoom = computeFitZoom(1200, 900, posterWidth, posterHeight);
    const displayHeight = posterHeight * displayScale * fitZoom;

    expect(displayHeight).toBeLessThanOrEqual(900 - 48 + 1);
  });
});

describe("clientToPoster with display cap", () => {
  it("maps screen coords through effective scale", () => {
    const posterWidth = 3508;
    const posterHeight = 4961;
    const zoom = 1;
    const effectiveScale = computeEffectiveScaleForPoster(zoom, posterWidth, posterHeight);
    const viewportRect = { left: 0, top: 0, width: 1000, height: 800 } as DOMRect;
    const panX = 100;
    const panY = 50;
    const clientX = panX + 500 * effectiveScale;
    const clientY = panY + 300 * effectiveScale;
    const posterPoint = clientToPoster(clientX, clientY, viewportRect, zoom, panX, panY, posterWidth, posterHeight);

    expect(posterPoint.x).toBeCloseTo(500, 5);
    expect(posterPoint.y).toBeCloseTo(300, 5);
  });
});

describe("computeFitFromViewportRect", () => {
  it("centers capped poster in viewport at fit zoom", () => {
    const rect = { width: 180, height: 800 } as DOMRectReadOnly;
    const posterWidth = 3508;
    const posterHeight = 4961;
    const { zoom, panX, panY } = computeFitFromViewportRect(rect, posterWidth, posterHeight);
    const displayScale = computeDisplayScale(posterWidth, posterHeight);
    const displayWidth = posterWidth * displayScale * zoom;
    const displayHeight = posterHeight * displayScale * zoom;

    expect(panX).toBeCloseTo((rect.width - displayWidth) / 2, 5);
    expect(panY).toBeCloseTo((rect.height - displayHeight) / 2, 5);
  });
});
