import { trackUmamiEvent } from "@/shared/lib/umami";

const WHEEL_ZOOM_TRACK_DEBOUNCE_MS = 400;

type CanvasZoomSource = "pinch" | "slider" | "wheel";

let wheelZoomTrackTimer: null | ReturnType<typeof setTimeout> = null;

function trackCanvasZoom(source: CanvasZoomSource): void {
  trackUmamiEvent("canvas_zoom", { source });
}

/** One event per slider drag / keyboard commit (Radix onValueCommit). */
export function trackCanvasZoomSlider(): void {
  trackCanvasZoom("slider");
}

/** One event per wheel-zoom burst (debounced). */
export function trackCanvasZoomWheel(): void {
  if (wheelZoomTrackTimer !== null) {
    clearTimeout(wheelZoomTrackTimer);
  }

  wheelZoomTrackTimer = setTimeout(() => {
    wheelZoomTrackTimer = null;
    trackCanvasZoom("wheel");
  }, WHEEL_ZOOM_TRACK_DEBOUNCE_MS);
}

/** One event when a pinch-to-zoom gesture ends. */
export function trackCanvasZoomPinch(): void {
  trackCanvasZoom("pinch");
}
