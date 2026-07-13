import { coerceCoordinateInputFormat } from "@/shared/lib/coordinate-input-format";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import { coerceStarMapShape, STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";

import {
  type DividerElement,
  type EditorElement,
  type ImageElement,
  type StarMapConfig,
  type StarMapElement,
  type StarMapRingFrame,
  type StarMapRingLineStyle,
  type TextElement,
} from "./types";

const HEX6_OR_8 = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

function coerceTimeString(value: unknown): string {
  if (typeof value !== "string" || !/^\d{2}:\d{2}/.test(value)) {
    return STAR_MAP_DEFAULTS.time;
  }

  return value.length === 5 ? `${value}:00` : value;
}

function coerceStarColorRaw(raw: Record<string, unknown>): string {
  if (typeof raw.starColor === "string") {
    return raw.starColor;
  }

  if (typeof raw.starsColor === "string") {
    return raw.starsColor;
  }

  return "#FFFFFF";
}

function finiteNumberOr(value: unknown, fallback: number): number {
  const n = Number(value);

  return Number.isFinite(n) ? n : fallback;
}

function numberFieldOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Aligns partial / legacy API config with star-map-service expectations (also used for controlled form fields). */
export function normalizeStarMapConfig(config: Record<string, unknown> | StarMapElement["config"]): StarMapConfig {
  const raw = config as Record<string, unknown>;
  const today = new Date().toISOString().slice(0, 10);
  const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : today;
  const time = coerceTimeString(raw.time);
  const lat = finiteNumberOr(raw.lat, STAR_MAP_DEFAULTS.lat);
  const lon = finiteNumberOr(raw.lon, STAR_MAP_DEFAULTS.lon);
  // English-only in the editor for now; celestial engine still supports other langs.
  const lang = STAR_MAP_DEFAULTS.lang;
  const locationLabel = typeof raw.locationLabel === "string" ? raw.locationLabel.trim().slice(0, 100) : "";
  const coordinateInputFormat = coerceCoordinateInputFormat(raw.coordinateInputFormat);
  const timezone = finiteNumberOr(raw.timezone, STAR_MAP_DEFAULTS.timezone);
  const shape = coerceStarMapShape(raw.shape);
  const backgroundColorRaw = typeof raw.backgroundColor === "string" ? raw.backgroundColor : "#000000";
  const starColorRaw = coerceStarColorRaw(raw);
  const bool = (key: string, defaultValue: boolean) => (typeof raw[key] === "boolean" ? raw[key] : defaultValue);
  const hex6or8 = HEX6_OR_8;
  const starColor = hex6or8.test(starColorRaw) ? starColorRaw : "#FFFFFF";
  const backgroundColor = hex6or8.test(backgroundColorRaw) ? backgroundColorRaw : "#000000";
  const mapRingFrames = normalizeMapRingFrames(raw.mapRingFrames);

  const mapTheme = mergeStarMapThemeDefaults({
    ...raw,
    date,
    time,
    lat,
    lon,
    lang,
    starColor,
    backgroundColor,
    useSpectralColors: false,
    mapTheme: raw.mapTheme,
  });

  return {
    date,
    time,
    lat,
    lon,
    lang,
    locationLabel,
    coordinateInputFormat,
    showEquatorialLine: bool("showEquatorialLine", STAR_MAP_DEFAULTS.showEquatorialLine),
    showGalacticPlane: STAR_MAP_DEFAULTS.showGalacticPlane,
    showEclipticLine: STAR_MAP_DEFAULTS.showEclipticLine,
    showSupergalacticPlane: STAR_MAP_DEFAULTS.showSupergalacticPlane,
    showMilkyWay: bool("showMilkyWay", STAR_MAP_DEFAULTS.showMilkyWay),
    showGrid: bool("showGrid", STAR_MAP_DEFAULTS.showGrid),
    showPlanets: bool("showPlanets", STAR_MAP_DEFAULTS.showPlanets),
    showStars: bool("showStars", STAR_MAP_DEFAULTS.showStars),
    showStarNames: bool("showStarNames", STAR_MAP_DEFAULTS.showStarNames),
    showPlanetNames: bool("showPlanetNames", STAR_MAP_DEFAULTS.showPlanetNames),
    showDSOs: bool("showDSOs", STAR_MAP_DEFAULTS.showDSOs),
    showDSONames: bool("showDSONames", STAR_MAP_DEFAULTS.showDSONames),
    showConstellationLines: bool("showConstellationLines", STAR_MAP_DEFAULTS.showConstellationLines),
    showConstellationNames: bool("showConstellationNames", STAR_MAP_DEFAULTS.showConstellationNames),
    showConstellationBoundaries: bool("showConstellationBoundaries", STAR_MAP_DEFAULTS.showConstellationBoundaries),
    width: numberFieldOr(raw.width, STAR_MAP_DEFAULTS.width),
    shape,
    starColor,
    backgroundColor,
    useSpectralColors: false,
    timezone,
    mapRingFrames,
    mapTheme,
  };
}

function normalizeRingFrame(item: unknown): null | StarMapRingFrame {
  if (!item || typeof item !== "object") {
    return null;
  }

  const row = item as Record<string, unknown>;
  const id = typeof row.id === "string" && row.id.trim() ? row.id.trim() : "";

  if (!id) {
    return null;
  }

  const name = typeof row.name === "string" && row.name.trim() ? row.name.trim() : id;
  const colorRaw = typeof row.color === "string" ? row.color : "#cbd5e1";
  const color = HEX6_OR_8.test(colorRaw) ? colorRaw : "#cbd5e1";
  const insetNum = Number(row.inset);
  const inset = Number.isFinite(insetNum) ? Math.round(insetNum) : 0;
  const swNum = Number(row.strokeWidth);
  const strokeWidth = Number.isFinite(swNum) ? Math.min(256, Math.max(1, Math.round(swNum))) : 2;
  const ls = row.lineStyle;
  const lineStyle: StarMapRingLineStyle = ls === "dashed" || ls === "dotted" || ls === "solid" ? ls : "solid";

  return { id, name, color, inset, strokeWidth, lineStyle };
}

function normalizeMapRingFrames(value: unknown): StarMapRingFrame[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const out: StarMapRingFrame[] = [];

  for (const item of value) {
    const frame = normalizeRingFrame(item);

    if (frame) {
      out.push(frame);
    }
  }

  return out;
}

/**
 * Stable JSON for `/star-map/preview` cache keys — omits decorative `mapRingFrames`
 * so ring edits do not refetch the astronomical SVG.
 */
export function starMapPreviewConfigJson(normalized: StarMapConfig): string {
  return JSON.stringify({ ...normalized, mapRingFrames: undefined });
}

/**
 * Stable JSON for sky geometry + projection (matches backend `resolveStarMapGeometry`,
 * except `width`: the service always renders a fixed master width; layout size is scaled in the client).
 * Editor refetches raw skeleton only when this string changes; theme/toggles bake in the browser.
 */
export function starMapGeometryConfigJson(normalized: StarMapConfig): string {
  return JSON.stringify({
    date: normalized.date,
    time: normalized.time,
    lat: normalized.lat,
    lon: normalized.lon,
    timezone: normalized.timezone,
    shape: normalized.shape,
    lang: normalized.lang,
  });
}

const MIN_STAR_MAP_LAYOUT_SIDE = 32;
const MIN_IMAGE_LAYOUT_SIDE = 32;

/** Poster-space limits when resizing a divider from the canvas handle. */
export const DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX = 8;
export const DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX = 1;
/** Poster-space minimum box side when scaling a text layer from the canvas handle. */
export const TEXT_CANVAS_RESIZE_MIN_SIDE_PX = 24;

/**
 * Builds a layout patch when resizing a star map on the canvas (circle keeps square + config.width).
 * Keeps the element's geometric center fixed on the poster so inspector "position" offsets stay stable.
 */
export function patchStarMapDimensionsForResize(
  element: StarMapElement,
  width: number,
  height: number,
): Partial<StarMapElement> {
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const normalized = normalizeStarMapConfig(element.config);

  if (normalized.shape === "circle") {
    const side = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(Math.min(width, height)));

    return {
      x: cx - side / 2,
      y: cy - side / 2,
      width: side,
      height: side,
      config: {
        ...element.config,
        width: side,
      },
    };
  }

  const nextW = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(width));
  const nextH = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(height));

  return {
    x: cx - nextW / 2,
    y: cy - nextH / 2,
    width: nextW,
    height: nextH,
  };
}

/**
 * Free resize from bottom-right handle: keeps layout top-left (poster x/y) fixed.
 * Circle layout stays square (side = min of requested width/height); updates config.width.
 */
export function patchStarMapDimensionsForFreeResizeAnchorTopLeft(
  element: StarMapElement,
  width: number,
  height: number,
  anchorPosterX: number,
  anchorPosterY: number,
): Partial<StarMapElement> {
  const normalized = normalizeStarMapConfig(element.config);

  if (normalized.shape === "circle") {
    const rw = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(width));
    const rh = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(height));
    const side = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(Math.min(rw, rh)));

    return {
      x: anchorPosterX,
      y: anchorPosterY,
      width: side,
      height: side,
      config: {
        ...element.config,
        width: side,
      },
    };
  }

  const nextW = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(width));
  const nextH = Math.max(MIN_STAR_MAP_LAYOUT_SIDE, Math.round(height));

  return {
    x: anchorPosterX,
    y: anchorPosterY,
    width: nextW,
    height: nextH,
  };
}

/**
 * Layout patch when resizing an image on the canvas: keeps aspect ratio of the
 * frame and preserves the element center (same center-lock idea as star map resize).
 */
export function patchImageDimensionsForProportionalResize(
  element: ImageElement,
  width: number,
  height: number,
): Partial<ImageElement> {
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const nextW = Math.max(MIN_IMAGE_LAYOUT_SIDE, Math.round(width));
  const nextH = Math.max(MIN_IMAGE_LAYOUT_SIDE, Math.round(height));

  return {
    x: cx - nextW / 2,
    y: cy - nextH / 2,
    width: nextW,
    height: nextH,
  };
}

/**
 * Free resize from bottom-right handle: keeps layout top-left (poster x/y) fixed.
 */
export function patchImageDimensionsForFreeResizeAnchorTopLeft(
  width: number,
  height: number,
  anchorPosterX: number,
  anchorPosterY: number,
): Partial<ImageElement> {
  const nextW = Math.max(MIN_IMAGE_LAYOUT_SIDE, Math.round(width));
  const nextH = Math.max(MIN_IMAGE_LAYOUT_SIDE, Math.round(height));

  return {
    x: anchorPosterX,
    y: anchorPosterY,
    width: nextW,
    height: nextH,
  };
}

/**
 * Proportional divider resize: keeps the element center fixed on the poster
 * (same idea as {@link patchImageDimensionsForProportionalResize}).
 */
export function patchDividerDimensionsResizeFromCenter(
  element: DividerElement,
  width: number,
  height: number,
): Partial<DividerElement> {
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const nextW = Math.max(DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX, Math.round(width));
  const nextH = Math.max(DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX, Math.round(height));

  return {
    x: cx - nextW / 2,
    y: cy - nextH / 2,
    width: nextW,
    height: nextH,
  };
}

/**
 * Free resize from bottom-right handle: keeps layout top-left (poster x/y) fixed.
 */
export function patchDividerDimensionsForFreeResizeAnchorTopLeft(
  width: number,
  height: number,
  anchorPosterX: number,
  anchorPosterY: number,
): Partial<DividerElement> {
  const nextW = Math.max(DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX, Math.round(width));
  const nextH = Math.max(DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX, Math.round(height));

  return {
    x: anchorPosterX,
    y: anchorPosterY,
    width: nextW,
    height: nextH,
  };
}

/**
 * Free resize from bottom-right handle: keeps layout top-left (poster x/y) fixed.
 */
export function patchTextDimensionsForFreeResizeAnchorTopLeft(
  width: number,
  height: number,
  anchorPosterX: number,
  anchorPosterY: number,
): Partial<TextElement> {
  const nextW = Math.max(TEXT_CANVAS_RESIZE_MIN_SIDE_PX, Math.round(width));
  const nextH = Math.max(TEXT_CANVAS_RESIZE_MIN_SIDE_PX, Math.round(height));

  return {
    x: anchorPosterX,
    y: anchorPosterY,
    width: nextW,
    height: nextH,
  };
}

/**
 * Proportional text box resize from the canvas handle with the element center fixed on the poster.
 */
export function patchTextDimensionsResizeFromCenter(
  element: Pick<EditorElement, "height" | "width" | "x" | "y">,
  width: number,
  height: number,
): Partial<TextElement> {
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const nextW = Math.max(TEXT_CANVAS_RESIZE_MIN_SIDE_PX, Math.round(width));
  const nextH = Math.max(TEXT_CANVAS_RESIZE_MIN_SIDE_PX, Math.round(height));

  return {
    x: cx - nextW / 2,
    y: cy - nextH / 2,
    width: nextW,
    height: nextH,
  };
}
