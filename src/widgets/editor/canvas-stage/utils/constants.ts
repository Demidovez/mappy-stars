import { type EditorElement } from "@/entities/project";

/** Shared workspace backdrop behind the poster on the canvas stage. */
export const EDITOR_WORKSPACE_BG_CLASS = "bg-[#ebebeb] dark:bg-[#232323]";

/** Loading placeholder poster surface; dark matches workspace so it does not flash white. */
export const EDITOR_POSTER_SKELETON_BG_CLASS = "bg-white dark:bg-[#232323]";

export const CANVAS_FRAME = "canvas-frame";
export const MIN_ZOOM = 0.05;
/** Display-space zoom cap — limits screenshot resolution atop {@link PREVIEW_MAX_EDGE_PX}. */
export const MAX_ZOOM = 3;
/** User-facing zoom range relative to “fit poster in viewport” (percent). */
export const ZOOM_HUD_MIN_PERCENT_OF_FIT = 10;
export const ZOOM_HUD_MAX_PERCENT_OF_FIT = 1000;
/** Max zoom for unauthenticated users (percent of fit). */
export const ZOOM_HUD_GUEST_MAX_PERCENT_OF_FIT = 150;
export const ZOOM_WHEEL_SENSITIVITY = 0.002;
export const VIEWPORT_PADDING = 48;
/** Mask alpha outside the poster (inside = 1). */
export const OUTSIDE_POSTER_MASK_ALPHA = 0.2;
/** Screen-space snap distance (CSS px); converted to poster units via zoom. */
export const ALIGN_SNAP_SCREEN_PX = 6;
/** Figma-style alignment guide color (snap to edges / peers). */
export const ALIGN_GUIDE_COLOR = "rgba(255, 59, 48, 0.95)";
/** Vertical guide when snapped to poster horizontal midpoint (same threshold as red guides). */
export const POSTER_CENTER_GUIDE_COLOR = "rgba(234, 179, 8, 0.92)";
/** Screen-space drag distance before a click becomes a marquee selection. */
export const MARQUEE_THRESHOLD_PX = 4;
/** Horizontal poster turn (Y axis) while reordering layers; pairs with per-layer translateZ. */
export const LAYER_ORDER_DRAG_PREVIEW_ROTATE_Y_DEG = 45;
/** Poster-space depth between successive stack indices (scaled by zoom for consistent screen depth). */
export const LAYER_ORDER_DRAG_Z_STEP_POSTER = 16;
/** Applied to fit zoom during layer reorder so tilted poster (rotateY) stays inside the viewport. */
export const LAYER_ORDER_DRAG_FIT_ZOOM_FACTOR = 0.9;

/**
 * Per-layer cast in 3D reorder mode: CSS drop-shadow follows painted pixels (not the layout box),
 * so silhouettes (maps, text) read more like a lifted object than a rectangular ring.
 */
export const LAYER_ORDER_DRAG_LAYER_DROP_SHADOW =
  "drop-shadow(0 12px 22px rgba(0, 0, 0, 0.32)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.22))";

/** Marquee rectangle stroke (Figma-style selection box, default blue). */
export const MARQUEE_STROKE = "rgba(33, 152, 237, 0.95)";
export const MARQUEE_STROKE_ON_BLUE_POSTER = "rgba(255, 255, 255, 0.95)";
export const RESIZE_HANDLE_ELEMENT_TYPES = new Set<EditorElement["type"]>([
  "star-map",
  "image",
  "divider",
  "text",
  "date",
  "coordinates",
]);
/** Debounce before GET `/star-map/preview` so rapid config edits coalesce. */
export const STAR_MAP_PREVIEW_DEBOUNCE_MS = 500;
/** Poster-space padding between element bounds and the blue selection chrome (inset inside the chrome). */
export const DIVIDER_SELECTION_CHROME_PAD_PX = 40;
