import {
  MAX_ZOOM,
  MIN_ZOOM,
  VIEWPORT_PADDING,
  ZOOM_HUD_MAX_PERCENT_OF_FIT,
  ZOOM_HUD_MIN_PERCENT_OF_FIT,
} from "./constants";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeFitZoom(
  viewportWidth: number,
  viewportHeight: number,
  posterWidth: number,
  posterHeight: number,
): number {
  const zw = (viewportWidth - VIEWPORT_PADDING) / posterWidth;
  const zh = (viewportHeight - VIEWPORT_PADDING) / posterHeight;

  return clamp(Math.min(zw, zh), MIN_ZOOM, MAX_ZOOM);
}

function zoomMinForFit(fitZ: number): number {
  return fitZ * (ZOOM_HUD_MIN_PERCENT_OF_FIT / 100);
}

function zoomMaxForFit(fitZ: number): number {
  return fitZ * (ZOOM_HUD_MAX_PERCENT_OF_FIT / 100);
}

export function clampZoomToFitHudRange(
  zoomValue: number,
  viewportWidth: number,
  viewportHeight: number,
  posterWidth: number,
  posterHeight: number,
): number {
  if (viewportWidth < 8 || viewportHeight < 8 || posterWidth <= 0 || posterHeight <= 0) {
    return zoomValue;
  }

  const fitZ = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);

  if (fitZ <= 1e-12) {
    return zoomValue;
  }

  return clamp(zoomValue, zoomMinForFit(fitZ), zoomMaxForFit(fitZ));
}

export function computeFitFromViewportRect(
  rect: DOMRectReadOnly,
  posterWidth: number,
  posterHeight: number,
): { panX: number; panY: number; zoom: number } {
  const nextZoom = computeFitZoom(rect.width, rect.height, posterWidth, posterHeight);

  return {
    zoom: nextZoom,
    panX: (rect.width - posterWidth * nextZoom) / 2,
    panY: (rect.height - posterHeight * nextZoom) / 2,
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
  z: number,
  px: number,
  py: number,
): { x: number; y: number } {
  const x = (clientX - viewportRect.left - px) / z;
  const y = (clientY - viewportRect.top - py) / z;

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
  viewportHeight: number;
  viewportWidth: number;
  zoom: number;
}): { panX: number; panY: number } {
  const { panX, panY, viewportHeight, viewportWidth, zoom: z } = args;
  const elemCenterX = (args.boundsLeft + args.boundsRight) / 2;
  const elemCenterY = (args.boundsTop + args.boundsBottom) / 2;
  const viewportCenterX = viewportWidth / 2;
  const viewportCenterY = viewportHeight / 2;
  const screenCenterX = panX + elemCenterX * z;
  const screenCenterY = panY + elemCenterY * z;

  return {
    panX: panX + (viewportCenterX - screenCenterX),
    panY: panY + (viewportCenterY - screenCenterY),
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
  viewportHeight: number;
  viewportWidth: number;
  zoom: number;
}): boolean {
  const { panX, panY, viewportHeight, viewportWidth, zoom: z } = args;
  const screenLeft = panX + args.boundsLeft * z;
  const screenTop = panY + args.boundsTop * z;
  const screenRight = panX + args.boundsRight * z;
  const screenBottom = panY + args.boundsBottom * z;

  return screenRight > 0 && screenLeft < viewportWidth && screenBottom > 0 && screenTop < viewportHeight;
}
