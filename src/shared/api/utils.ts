import { mergeStarMapThemeDefaults } from "../lib/map-theme-merge";

import {
  type DividerElement,
  type ImageElement,
  type StarMapConfig,
  type StarMapElement,
  type StarMapRingFrame,
  type StarMapRingLineStyle,
} from "./types";

/** Aligns partial / legacy API config with star-map-service expectations (also used for controlled form fields). */
export function normalizeStarMapConfig(
  config: StarMapElement["config"] | Record<string, unknown>,
): StarMapConfig {
  const raw = config as Record<string, unknown>;
  const today = new Date().toISOString().slice(0, 10);

  const date =
    typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
      ? raw.date
      : today;

  const time =
    typeof raw.time === "string" && /^\d{2}:\d{2}/.test(raw.time)
      ? raw.time.length === 5
        ? `${raw.time}:00`
        : raw.time
      : "21:00:00";

  const latNum = Number(raw.lat);
  const lonNum = Number(raw.lon);
  const lat = Number.isFinite(latNum) ? latNum : 55.7558;
  const lon = Number.isFinite(lonNum) ? lonNum : 37.6173;
  const lang = typeof raw.lang === "string" ? raw.lang : "ru";
  const tzNum = Number(raw.timezone);
  const timezone = Number.isFinite(tzNum) ? tzNum : 3;

  const shape: StarMapConfig["shape"] =
    raw.shape === "rect" || raw.shape === "square" ? "rect" : "circle";

  const backgroundColorRaw =
    typeof raw.backgroundColor === "string" ? raw.backgroundColor : "#000000";

  const starColorRaw =
    typeof raw.starColor === "string"
      ? raw.starColor
      : typeof raw.starsColor === "string"
        ? raw.starsColor
        : "#FFFFFF";

  const bool = (key: string, defaultValue: boolean) =>
    typeof raw[key] === "boolean" ? (raw[key] as boolean) : defaultValue;

  const hex6or8 = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
  const starColor = hex6or8.test(starColorRaw) ? starColorRaw : "#FFFFFF";

  const backgroundColor = hex6or8.test(backgroundColorRaw)
    ? backgroundColorRaw
    : "#000000";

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
    showEquatorialLine: bool("showEquatorialLine", false),
    showGalacticPlane: false,
    showEclipticLine: false,
    showSupergalacticPlane: false,
    showMilkyWay: bool("showMilkyWay", true),
    showGrid: bool("showGrid", true),
    showPlanets: bool("showPlanets", true),
    showStars: bool("showStars", true),
    showStarNames: bool("showStarNames", true),
    showPlanetNames: bool("showPlanetNames", true),
    showDSOs: bool("showDSOs", true),
    showDSONames: bool("showDSONames", true),
    showConstellationLines: bool("showConstellationLines", true),
    showConstellationNames: bool("showConstellationNames", true),
    showConstellationBoundaries: bool("showConstellationBoundaries", false),
    width:
      typeof raw.width === "number" && Number.isFinite(raw.width)
        ? raw.width
        : 600,
    shape,
    starColor,
    backgroundColor,
    useSpectralColors: false,
    timezone,
    mapRingFrames,
    mapTheme,
  };
}

function normalizeMapRingFrames(value: unknown): StarMapRingFrame[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const out: StarMapRingFrame[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const row = item as Record<string, unknown>;
    const id = typeof row.id === "string" && row.id.trim() ? row.id.trim() : "";

    if (!id) {
      continue;
    }

    const name =
      typeof row.name === "string" && row.name.trim() ? row.name.trim() : id;

    const colorRaw = typeof row.color === "string" ? row.color : "#cbd5e1";
    const hex6or8 = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
    const color = hex6or8.test(colorRaw) ? colorRaw : "#cbd5e1";
    const insetNum = Number(row.inset);
    const inset = Number.isFinite(insetNum) ? Math.round(insetNum) : 0;
    const swNum = Number(row.strokeWidth);

    const strokeWidth = Number.isFinite(swNum)
      ? Math.min(256, Math.max(1, Math.round(swNum)))
      : 2;

    const ls = row.lineStyle;

    const lineStyle: StarMapRingLineStyle =
      ls === "dashed" || ls === "dotted" || ls === "solid" ? ls : "solid";

    out.push({ id, name, color, inset, strokeWidth, lineStyle });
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
    const side = Math.max(
      MIN_STAR_MAP_LAYOUT_SIDE,
      Math.round(Math.min(width, height)),
    );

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

    const side = Math.max(
      MIN_STAR_MAP_LAYOUT_SIDE,
      Math.round(Math.min(rw, rh)),
    );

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

  const nextH = Math.max(
    DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX,
    Math.round(height),
  );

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

  const nextH = Math.max(
    DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX,
    Math.round(height),
  );

  return {
    x: anchorPosterX,
    y: anchorPosterY,
    width: nextW,
    height: nextH,
  };
}
