import { computeEffectiveScaleForPoster } from "./display-scale";

export interface PosterPoint {
  x: number;
  y: number;
}

export interface ViewPan {
  panX: number;
  panY: number;
}

/** Poster-space point under a viewport-local pivot; used when zoom changes around a fixed screen point. */
export function posterPointUnderViewportPivot(args: {
  panX: number;
  panY: number;
  pivotX: number;
  pivotY: number;
  posterHeight: number;
  posterWidth: number;
  zoom: number;
}): PosterPoint {
  const effectiveScale = computeEffectiveScaleForPoster(args.zoom, args.posterWidth, args.posterHeight);

  return {
    x: (args.pivotX - args.panX) / effectiveScale,
    y: (args.pivotY - args.panY) / effectiveScale,
  };
}

/** Pan that keeps `posterPoint` under the same viewport-local pivot after zoom changes. */
export function panForPosterPointAtViewportPivot(args: {
  panX: number;
  panY: number;
  pivotX: number;
  pivotY: number;
  posterHeight: number;
  posterPoint: PosterPoint;
  posterWidth: number;
  zoom: number;
}): ViewPan {
  const effectiveScale = computeEffectiveScaleForPoster(args.zoom, args.posterWidth, args.posterHeight);

  return {
    panX: args.pivotX - args.posterPoint.x * effectiveScale,
    panY: args.pivotY - args.posterPoint.y * effectiveScale,
  };
}

/** Pan after zoom changes while keeping the poster point under the viewport pivot fixed. */
export function panForZoomChangeAtViewportPivot(args: {
  fromZoom: number;
  panX: number;
  panY: number;
  pivotX: number;
  pivotY: number;
  posterHeight: number;
  posterWidth: number;
  toZoom: number;
}): ViewPan {
  const posterPoint = posterPointUnderViewportPivot({
    panX: args.panX,
    panY: args.panY,
    pivotX: args.pivotX,
    pivotY: args.pivotY,
    zoom: args.fromZoom,
    posterWidth: args.posterWidth,
    posterHeight: args.posterHeight,
  });

  return panForPosterPointAtViewportPivot({
    panX: args.panX,
    panY: args.panY,
    pivotX: args.pivotX,
    pivotY: args.pivotY,
    zoom: args.toZoom,
    posterWidth: args.posterWidth,
    posterHeight: args.posterHeight,
    posterPoint,
  });
}

/** Zoom around a viewport-local pivot while preserving the poster point under the pivot. */
export function zoomAroundViewportPivot(args: {
  nextZoom: number;
  panX: number;
  panY: number;
  pivotX: number;
  pivotY: number;
  posterHeight: number;
  posterWidth: number;
  zoom: number;
}): { panX: number; panY: number; zoom: number } {
  const nextPan = panForZoomChangeAtViewportPivot({
    fromZoom: args.zoom,
    panX: args.panX,
    panY: args.panY,
    pivotX: args.pivotX,
    pivotY: args.pivotY,
    posterHeight: args.posterHeight,
    posterWidth: args.posterWidth,
    toZoom: args.nextZoom,
  });

  return {
    zoom: args.nextZoom,
    panX: nextPan.panX,
    panY: nextPan.panY,
  };
}
