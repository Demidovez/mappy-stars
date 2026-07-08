import {
  MAX_ZOOM,
  MIN_ZOOM,
  VIEWPORT_PADDING,
  ZOOM_HUD_GUEST_MAX_PERCENT_OF_FIT,
  ZOOM_HUD_MAX_PERCENT_OF_FIT,
  ZOOM_HUD_MIN_PERCENT_OF_FIT,
} from "./constants";
import { computeDisplayScale, computeEffectiveScaleForPoster } from "./display-scale";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeFitZoom(
  viewportWidth: number,
  viewportHeight: number,
  posterWidth: number,
  posterHeight: number,
): number {
  const displayScale = computeDisplayScale(posterWidth, posterHeight);
  const displayWidth = posterWidth * displayScale;
  const displayHeight = posterHeight * displayScale;
  const zw = (viewportWidth - VIEWPORT_PADDING) / displayWidth;
  const zh = (viewportHeight - VIEWPORT_PADDING) / displayHeight;

  return clamp(Math.min(zw, zh), MIN_ZOOM, MAX_ZOOM);
}

function zoomMinForFit(fitZ: number): number {
  return fitZ * (ZOOM_HUD_MIN_PERCENT_OF_FIT / 100);
}

function zoomMaxForFit(fitZ: number, maxPercentOfFit: number): number {
  return fitZ * (maxPercentOfFit / 100);
}

export function resolveZoomHudMaxPercentOfFit(isAuthenticated: boolean): number {
  return isAuthenticated ? ZOOM_HUD_MAX_PERCENT_OF_FIT : ZOOM_HUD_GUEST_MAX_PERCENT_OF_FIT;
}

export function clampZoomToFitHudRange(
  zoomValue: number,
  viewportWidth: number,
  viewportHeight: number,
  posterWidth: number,
  posterHeight: number,
  maxPercentOfFit: number = ZOOM_HUD_MAX_PERCENT_OF_FIT,
): number {
  if (viewportWidth < 8 || viewportHeight < 8 || posterWidth <= 0 || posterHeight <= 0) {
    return zoomValue;
  }

  const fitZ = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);

  if (fitZ <= 1e-12) {
    return zoomValue;
  }

  return clamp(zoomValue, zoomMinForFit(fitZ), zoomMaxForFit(fitZ, maxPercentOfFit));
}

export function computeFitFromViewportRect(
  rect: DOMRectReadOnly,
  posterWidth: number,
  posterHeight: number,
): { panX: number; panY: number; zoom: number } {
  const displayScale = computeDisplayScale(posterWidth, posterHeight);
  const nextZoom = computeFitZoom(rect.width, rect.height, posterWidth, posterHeight);

  return {
    zoom: nextZoom,
    panX: (rect.width - posterWidth * displayScale * nextZoom) / 2,
    panY: (rect.height - posterHeight * displayScale * nextZoom) / 2,
  };
}

export function spaceKeyActivatesCanvasPan(target: EventTarget | null, canvasRoot: HTMLElement | null): boolean {
  if (!target || !(target instanceof HTMLElement)) {
    return false;
  }

  if (target.closest("input, textarea, select, [contenteditable='true']")) {
    return false;
  }

  if (!canvasRoot?.contains(target)) {
    return false;
  }

  return true;
}

export function clientToPoster(
  clientX: number,
  clientY: number,
  viewportRect: DOMRect,
  zoom: number,
  panX: number,
  panY: number,
  posterWidth: number,
  posterHeight: number,
): { x: number; y: number } {
  const effectiveScale = computeEffectiveScaleForPoster(zoom, posterWidth, posterHeight);
  const x = (clientX - viewportRect.left - panX) / effectiveScale;
  const y = (clientY - viewportRect.top - panY) / effectiveScale;

  return { x, y };
}

/** Pan delta that centers poster-space bounds in the viewport at the current zoom. */
export function computePanToCenterBoundsInViewport(args: {
  boundsBottom: number;
  boundsLeft: number;
  boundsRight: number;
  boundsTop: number;
  panX: number;
  panY: number;
  posterHeight: number;
  posterWidth: number;
  viewportHeight: number;
  viewportWidth: number;
  zoom: number;
}): { panX: number; panY: number } {
  const effectiveScale = computeEffectiveScaleForPoster(args.zoom, args.posterWidth, args.posterHeight);
  const elemCenterX = (args.boundsLeft + args.boundsRight) / 2;
  const elemCenterY = (args.boundsTop + args.boundsBottom) / 2;
  const viewportCenterX = args.viewportWidth / 2;
  const viewportCenterY = args.viewportHeight / 2;
  const screenCenterX = args.panX + elemCenterX * effectiveScale;
  const screenCenterY = args.panY + elemCenterY * effectiveScale;

  return {
    panX: args.panX + (viewportCenterX - screenCenterX),
    panY: args.panY + (viewportCenterY - screenCenterY),
  };
}

/** True when poster-space bounds intersect the viewport at the current pan/zoom. */
export function areBoundsVisibleInViewport(args: {
  boundsBottom: number;
  boundsLeft: number;
  boundsRight: number;
  boundsTop: number;
  panX: number;
  panY: number;
  posterHeight: number;
  posterWidth: number;
  viewportHeight: number;
  viewportWidth: number;
  zoom: number;
}): boolean {
  const effectiveScale = computeEffectiveScaleForPoster(args.zoom, args.posterWidth, args.posterHeight);
  const screenLeft = args.panX + args.boundsLeft * effectiveScale;
  const screenTop = args.panY + args.boundsTop * effectiveScale;
  const screenRight = args.panX + args.boundsRight * effectiveScale;
  const screenBottom = args.panY + args.boundsBottom * effectiveScale;

  return screenRight > 0 && screenLeft < args.viewportWidth && screenBottom > 0 && screenTop < args.viewportHeight;
}
