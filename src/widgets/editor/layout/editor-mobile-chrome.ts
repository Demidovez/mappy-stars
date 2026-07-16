/**
 * Shared mobile editor chrome metrics.
 * Bottom nav: pt-1.5 + ~2.75rem tab stack + pb max(0.5rem, safe-area).
 * Canvas padding and Zoom HUD must clear the same stack.
 */

/** Tailwind class: canvas area padding above the bottom nav (incl. safe-area). */
export const EDITOR_MOBILE_CANVAS_BOTTOM_PAD_CLASS = "pb-[calc(3.75rem+env(safe-area-inset-bottom))]";

/**
 * Zoom HUD bottom offset: nav chrome (3.75rem) + gap (0.5rem) + safe-area.
 * Replaces a fixed `bottom-20` that clips under the home indicator on notched phones.
 */
export const EDITOR_MOBILE_ZOOM_HUD_BOTTOM_CLASS = "bottom-[calc(3.75rem+0.5rem+env(safe-area-inset-bottom))]";

/** Drawer content padding so the sheet sits above the bottom nav. */
export const EDITOR_MOBILE_SHEET_BOTTOM_PAD_CLASS =
  "pb-[max(calc(3.75rem+0.75rem),calc(3.75rem+env(safe-area-inset-bottom)))]";

/** Layers / Add sheet body height — flexible for short (landscape) viewports. */
export const EDITOR_MOBILE_SHEET_BODY_LAYERS_CLASS =
  "flex h-[min(55dvh,480px)] max-h-[calc(100dvh-9.5rem-env(safe-area-inset-bottom))] min-h-0 flex-col";

/** Properties sheet body height — taller than layers, still capped on short screens. */
export const EDITOR_MOBILE_SHEET_BODY_PROPERTIES_CLASS =
  "flex h-[min(65dvh,600px)] max-h-[calc(100dvh-9.5rem-env(safe-area-inset-bottom))] min-h-0 flex-col";
