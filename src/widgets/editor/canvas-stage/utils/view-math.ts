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
