/** Sensitivity for pinch-to-zoom (higher = faster zoom). */
export const PINCH_ZOOM_SENSITIVITY = 1;

export function pointerDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  return Math.hypot(dx, dy);
}

export function pointerMidpoint(a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function computePinchZoomRatio(startDistance: number, currentDistance: number): number {
  if (startDistance <= 0 || currentDistance <= 0) {
    return 1;
  }

  return currentDistance / startDistance;
}
