import { randomUUID } from "node:crypto";

import { ProjectElementType } from "@/server/modules/common/enums";
import { mergeStarMapThemeDefaults } from "@/server/modules/map-theme/merge-defaults";

import {
  normalizePosterBackgroundImageVisible,
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  normalizePosterBackgroundUserImageId,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "./poster-background";
import { DEFAULT_NEW_PROJECT_POSTER_PX, POSTER_MAX_EDGE_PX, POSTER_MIN_EDGE_PX } from "./poster-dimensions";

import type { NormalizedElement, ProjectElementInput } from "./types";

export interface NormalizedCanvasSettings {
  backgroundColor: string;
  posterBackgroundImageVisible: boolean;
  posterBackgroundObjectFit: PosterBackgroundObjectFit;
  posterBackgroundObjectPosition: PosterBackgroundObjectPosition;
  posterBackgroundUserImageId: null | string;
  posterHeight: number;
  posterWidth: number;
}

const STARTER_LAYOUT_BASE_WIDTH = 900;
const STARTER_LAYOUT_BASE_HEIGHT = 1200;

function isPresentFiniteNumber(value: unknown): boolean {
  const isPresent = value !== undefined && value !== null && value !== "";

  return isPresent && Number.isFinite(Number(value));
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}

function normalizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();

  return /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(trimmed) ? trimmed : fallback;
}

function normalizeDate(value: unknown): string {
  if (typeof value !== "string") {
    return new Date().toISOString().slice(0, 10);
  }

  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toISOString().slice(0, 10);
}

function dividerStrokeColorForCanvas(backgroundColor: string): string {
  const hex = normalizeColor(backgroundColor, "#ffffff");
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);

  if (!m) {
    return "#000000";
  }

  const r = Number.parseInt(m[1] ?? "0", 16);
  const g = Number.parseInt(m[2] ?? "0", 16);
  const b = Number.parseInt(m[3] ?? "0", 16);
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return l < 0.2 ? "#ffffff" : "#000000";
}

/** Map interior from poster, then star color from map (same rule as divider stroke). */
function starMapContrastColorsFromPosterBackground(posterBgInput: unknown): {
  mapBackground: string;
  starColor: string;
} {
  const posterBg = normalizeColor(posterBgInput ?? "#ffffff", "#ffffff");
  const mapBackground = dividerStrokeColorForCanvas(posterBg);
  const starColor = dividerStrokeColorForCanvas(mapBackground);

  return { mapBackground, starColor };
}

function normalizeRingFrameRow(item: unknown): null | Record<string, unknown> {
  if (!item || typeof item !== "object") {
    return null;
  }

  const row = item as Record<string, unknown>;
  const id = typeof row.id === "string" && row.id.trim() ? row.id.trim() : "";

  if (!id) {
    return null;
  }

  const name = typeof row.name === "string" && row.name.trim() ? row.name.trim() : id;
  const insetNum = Number(row.inset);
  const inset = Number.isFinite(insetNum) ? Math.round(insetNum) : 0;
  const swNum = Number(row.strokeWidth);
  const strokeWidth = Number.isFinite(swNum) ? clamp(Math.round(swNum), 1, 512) : 2;
  const ls = row.lineStyle;
  const lineStyle = ls === "dashed" || ls === "dotted" || ls === "solid" ? ls : "solid";

  return {
    id,
    name,
    color: normalizeColor(row.color, "#cbd5e1"),
    inset,
    strokeWidth,
    lineStyle,
  };
}

function normalizeMapRingFrames(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) {
    return [];
  }

  const out: Array<Record<string, unknown>> = [];

  for (const item of value) {
    const row = normalizeRingFrameRow(item);

    if (row) {
      out.push(row);
    }
  }

  return out;
}

function getElementDefaults(type: ProjectElementType): {
  config: Record<string, unknown>;
  name: string;
} {
  switch (type) {
    case ProjectElementType.StarMap:
      return {
        name: "Star map",
        config: {
          date: new Date().toISOString().slice(0, 10),
          time: "21:00:00",
          lat: 55.7558,
          lon: 37.6173,
          lang: "ru",
          showEquatorialLine: false,
          showGalacticPlane: false,
          showEclipticLine: false,
          showSupergalacticPlane: false,
          showMilkyWay: true,
          showGrid: true,
          showPlanets: true,
          showStars: true,
          showStarNames: true,
          showPlanetNames: true,
          showDSOs: true,
          showDSONames: true,
          showConstellationLines: true,
          showConstellationNames: true,
          showConstellationBoundaries: false,
          shape: "circle",
          useSpectralColors: false,
          timezone: 3,
          width: 660,
          mapRingFrames: [],
        },
      };
    case ProjectElementType.Date:
      return {
        name: "Date",
        config: {
          date: new Date().toISOString().slice(0, 10),
          format: "long",
          color: "#f8fafc",
          fontFamily: "Georgia",
          fontSize: 34,
          fontWeight: 600,
        },
      };
    case ProjectElementType.Divider:
      return {
        name: "Divider",
        config: {
          color: "#000000",
          lineStyle: "solid",
          opacity: 100,
        },
      };
    case ProjectElementType.CanvasFrame:
      return {
        name: "Canvas frame",
        config: {
          borderRadius: 0,
        },
      };
    case ProjectElementType.Coordinates:
      return {
        name: "Coordinates",
        config: {
          lat: 55.7558,
          lon: 37.6173,
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 28,
          align: "center",
        },
      };
    case ProjectElementType.Text:
      return {
        name: "Text",
        config: {
          text: "A day written in the stars",
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 32,
          align: "center",
        },
      };
    case ProjectElementType.Image:
      return {
        name: "Image",
        config: {
          userImageId: "",
          objectFit: "cover",
          objectPosition: "center",
        },
      };

    default: {
      const _exhaustive: never = type;

      throw new Error(`Unhandled element type: ${String(_exhaustive)}`);
    }
  }
}

// Small coercion helpers keep the per-type normalizers free of inline
// `??` / `typeof` operators (which otherwise inflate cognitive complexity).
const boolOr = (value: unknown, fallback: boolean): boolean => Boolean(value ?? fallback);
const numOr = (value: unknown, fallback: number): number => Number(value ?? fallback);
const strOr = (value: unknown, fallback: string): string => (typeof value === "string" ? value : fallback);

function normalizeStarMapConfigFields(
  config: Record<string, unknown>,
  posterBackgroundColor?: string,
): Record<string, unknown> {
  const { mapBackground: defaultMapBg, starColor: defaultStarColor } =
    starMapContrastColorsFromPosterBackground(posterBackgroundColor);

  const starColor = normalizeColor(config.starColor, defaultStarColor);
  const backgroundColor = normalizeColor(config.backgroundColor, defaultMapBg);

  const mapTheme = mergeStarMapThemeDefaults({
    ...config,
    starColor,
    backgroundColor,
  });

  return {
    date: normalizeDate(config.date),
    time: strOr(config.time, "21:00:00"),
    lat: numOr(config.lat, 55.7558),
    lon: numOr(config.lon, 37.6173),
    lang: strOr(config.lang, "ru"),
    showEquatorialLine: boolOr(config.showEquatorialLine, false),
    showGalacticPlane: false,
    showEclipticLine: false,
    showSupergalacticPlane: false,
    showMilkyWay: boolOr(config.showMilkyWay, true),
    showGrid: boolOr(config.showGrid, true),
    showPlanets: boolOr(config.showPlanets, true),
    showStars: boolOr(config.showStars, true),
    showStarNames: boolOr(config.showStarNames, true),
    showPlanetNames: boolOr(config.showPlanetNames, true),
    showDSOs: boolOr(config.showDSOs, true),
    showDSONames: boolOr(config.showDSONames, true),
    showConstellationLines: boolOr(config.showConstellationLines, true),
    showConstellationNames: boolOr(config.showConstellationNames, true),
    showConstellationBoundaries: boolOr(config.showConstellationBoundaries, false),
    shape: config.shape === "rect" ? "rect" : "circle",
    starColor,
    backgroundColor,
    useSpectralColors: false,
    timezone: numOr(config.timezone, 3),
    width: clamp(Math.round(numOr(config.width, 600)), 100, 120_000),
    mapRingFrames: normalizeMapRingFrames(config.mapRingFrames),
    mapTheme,
  };
}

function normalizeDateConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  return {
    date: normalizeDate(config.date),
    format: strOr(config.format, "long"),
    color: normalizeColor(config.color, "#f8fafc"),
    fontFamily: strOr(config.fontFamily, "Georgia"),
    fontSize: clamp(numOr(config.fontSize, 34), 12, 400),
    fontWeight: clamp(numOr(config.fontWeight, 600), 300, 900),
  };
}

function normalizeDividerConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  const lineStyleRaw = config.lineStyle;
  const lineStyle = lineStyleRaw === "dashed" || lineStyleRaw === "solid" ? lineStyleRaw : "solid";

  return {
    color: normalizeColor(config.color, "#000000"),
    lineStyle,
    opacity: clamp(numOr(config.opacity, 100), 0, 100),
  };
}

function normalizeCanvasFrameConfigFields(
  config: Record<string, unknown>,
  posterW: number,
  posterH: number,
  posterBackgroundColor?: string,
): Record<string, unknown> {
  const posterBgHex = normalizeColor(posterBackgroundColor ?? "#ffffff", "#ffffff");
  const defaultStroke = Math.max(1, Math.round(posterW * 0.01));
  const rawSw = config.strokeWidth;
  const strokeWidth = clamp(isPresentFiniteNumber(rawSw) ? Number(rawSw) : defaultStroke, 1, 400);
  const maxInset = Math.max(0, Math.min(posterW, posterH) / 2 - strokeWidth / 2);
  const defaultInset = Math.round(posterW * 0.04);
  const rawInset = config.inset;
  const inset = clamp(isPresentFiniteNumber(rawInset) ? Number(rawInset) : defaultInset, 0, maxInset);
  const innerW = Math.max(0, posterW - 2 * inset - strokeWidth);
  const innerH = Math.max(0, posterH - 2 * inset - strokeWidth);
  const maxR = Math.max(0, Math.min(innerW, innerH) / 2);
  const borderRadius = clamp(numOr(config.borderRadius, 0), 0, maxR);
  const defaultColor = dividerStrokeColorForCanvas(posterBgHex);

  return {
    color: normalizeColor(config.color, defaultColor),
    strokeWidth,
    inset,
    borderRadius,
  };
}

function normalizeCoordinatesConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  const lat = numOr(config.lat, 55.7558);
  const lon = numOr(config.lon, 37.6173);

  return {
    lat: Number.isFinite(lat) ? lat : 55.7558,
    lon: Number.isFinite(lon) ? lon : 37.6173,
    color: normalizeColor(config.color, "#e2e8f0"),
    fontFamily: strOr(config.fontFamily, "Inter"),
    fontSize: clamp(numOr(config.fontSize, 28), 12, 400),
    align: config.align === "left" || config.align === "right" ? config.align : "center",
  };
}

function normalizeTextConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  return {
    text: strOr(config.text, "A day written in the stars"),
    color: normalizeColor(config.color, "#e2e8f0"),
    fontFamily: strOr(config.fontFamily, "Inter"),
    fontSize: clamp(numOr(config.fontSize, 32), 12, 400),
    align: config.align === "left" || config.align === "right" ? config.align : "center",
  };
}

function normalizeImageConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  const rawId = typeof config.userImageId === "string" ? config.userImageId.trim() : "";
  const uuidOk = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(rawId) && rawId.length === 36;

  return {
    userImageId: uuidOk ? rawId : "",
    objectFit: normalizePosterBackgroundObjectFit(config.objectFit),
    objectPosition: normalizePosterBackgroundObjectPosition(config.objectPosition),
  };
}

function normalizeConfig(
  type: ProjectElementType,
  config: Record<string, unknown>,
  posterW: number,
  posterH: number,
  posterBackgroundColor?: string,
): Record<string, unknown> {
  switch (type) {
    case ProjectElementType.StarMap:
      return normalizeStarMapConfigFields(config, posterBackgroundColor);
    case ProjectElementType.Date:
      return normalizeDateConfigFields(config);
    case ProjectElementType.Divider:
      return normalizeDividerConfigFields(config);
    case ProjectElementType.CanvasFrame:
      return normalizeCanvasFrameConfigFields(config, posterW, posterH, posterBackgroundColor);
    case ProjectElementType.Coordinates:
      return normalizeCoordinatesConfigFields(config);
    case ProjectElementType.Text:
      return normalizeTextConfigFields(config);
    case ProjectElementType.Image:
      return normalizeImageConfigFields(config);

    default: {
      const _exhaustive: never = type;

      throw new Error(`Unhandled element type in normalizeConfig: ${String(_exhaustive)}`);
    }
  }
}

/** Normalizes star-map element config (including `mapTheme`) for API and persistence. */
export function normalizeStarMapElementConfig(config: Record<string, unknown>): Record<string, unknown> {
  return normalizeConfig(ProjectElementType.StarMap, config, 1000, 1000, undefined);
}

export function normalizeCanvasSettings(input: {
  backgroundColor?: string;
  posterBackgroundImageVisible?: unknown;
  posterBackgroundObjectFit?: unknown;
  posterBackgroundObjectPosition?: unknown;
  posterBackgroundUserImageId?: null | string;
  posterHeight?: number;
  posterWidth?: number;
}): NormalizedCanvasSettings {
  return {
    posterWidth: clamp(
      Math.round(input.posterWidth ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth),
      POSTER_MIN_EDGE_PX,
      POSTER_MAX_EDGE_PX,
    ),
    posterHeight: clamp(
      Math.round(input.posterHeight ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight),
      POSTER_MIN_EDGE_PX,
      POSTER_MAX_EDGE_PX,
    ),
    backgroundColor: normalizeColor(input.backgroundColor, "#0f172a"),
    posterBackgroundUserImageId: normalizePosterBackgroundUserImageId(input.posterBackgroundUserImageId),
    posterBackgroundObjectFit: normalizePosterBackgroundObjectFit(input.posterBackgroundObjectFit),
    posterBackgroundObjectPosition: normalizePosterBackgroundObjectPosition(input.posterBackgroundObjectPosition),
    posterBackgroundImageVisible: normalizePosterBackgroundImageVisible(input.posterBackgroundImageVisible),
  };
}

/**
 * Persists element positions as sent by the client, including partial
 * off-canvas placement. Only rejects non-finite values and caps extremes.
 */
export function normalizeElements(
  elements: ProjectElementInput[],
  canvas?: NormalizedCanvasSettings,
): NormalizedElement[] {
  const posterW = canvas?.posterWidth ?? POSTER_MAX_EDGE_PX;
  const posterH = canvas?.posterHeight ?? POSTER_MAX_EDGE_PX;
  const margin = 120_000;

  return elements.map((element, index) => {
    const defaults = getElementDefaults(element.type);
    const rawX = Number(element.x);
    const rawY = Number(element.y);
    const x = Number.isFinite(rawX) ? clamp(rawX, -margin, posterW + margin) : 0;
    const y = Number.isFinite(rawY) ? clamp(rawY, -margin, posterH + margin) : 0;
    const isDivider = element.type === ProjectElementType.Divider;
    const width = clamp(Number(element.width), isDivider ? 4 : 40, 120_000);
    const height = clamp(Number(element.height), isDivider ? 1 : 20, 120_000);
    const rotation = clamp(element.rotation ?? 0, -360, 360);

    const config = normalizeConfig(
      element.type,
      element.config ?? defaults.config,
      posterW,
      posterH,
      canvas?.backgroundColor,
    );

    if (element.type === ProjectElementType.CanvasFrame) {
      return {
        id: element.id ?? randomUUID(),
        type: element.type,
        name: element.name?.trim() || defaults.name,
        layerOrder: index,
        x: 0,
        y: 0,
        width: posterW,
        height: posterH,
        rotation: 0,
        locked: Boolean(element.locked),
        visible: element.visible !== false,
        config,
      };
    }

    return {
      id: element.id ?? randomUUID(),
      type: element.type,
      name: element.name?.trim() || defaults.name,
      layerOrder: index,
      x,
      y,
      width,
      height,
      rotation,
      locked: Boolean(element.locked),
      visible: element.visible !== false,
      config,
    };
  });
}

export function createStarterElements(canvas: NormalizedCanvasSettings): NormalizedElement[] {
  const w0 = STARTER_LAYOUT_BASE_WIDTH;
  const h0 = STARTER_LAYOUT_BASE_HEIGHT;
  const sx = canvas.posterWidth / w0;
  const sy = canvas.posterHeight / h0;
  const fontScale = Math.sqrt(sx * sy);
  const r = (n: number) => Math.round(n);
  const { mapBackground, starColor } = starMapContrastColorsFromPosterBackground(canvas.backgroundColor);
  const mapW = r(canvas.posterWidth * 0.7);
  const mapH = mapW;

  return normalizeElements(
    [
      {
        type: ProjectElementType.StarMap,
        name: "Star map",
        x: r(120 * sx),
        y: r(120 * sy),
        width: mapW,
        height: mapH,
        config: {
          date: new Date().toISOString().slice(0, 10),
          time: "21:00:00",
          lat: 55.7558,
          lon: 37.6173,
          lang: "ru",
          showEquatorialLine: false,
          showGalacticPlane: false,
          showEclipticLine: false,
          showSupergalacticPlane: false,
          showMilkyWay: true,
          showGrid: true,
          showPlanets: true,
          showStars: true,
          showStarNames: true,
          showPlanetNames: true,
          showDSOs: true,
          showDSONames: true,
          showConstellationLines: true,
          showConstellationNames: true,
          showConstellationBoundaries: false,
          shape: "circle",
          starColor,
          backgroundColor: mapBackground,
          useSpectralColors: false,
          timezone: 3,
          width: mapW,
          mapRingFrames: [],
          mapTheme: mergeStarMapThemeDefaults({
            starColor,
            backgroundColor: mapBackground,
            mapTheme: {},
          }),
        },
      },
      {
        type: ProjectElementType.Date,
        name: "Date",
        x: r(220 * sx),
        y: r(650 * sy),
        width: r(460 * sx),
        height: r(60 * sy),
        config: {
          date: new Date().toISOString().slice(0, 10),
          format: "long",
          color: "#f8fafc",
          fontFamily: "Georgia",
          fontSize: r(34 * fontScale),
          fontWeight: 600,
        },
      },
      {
        type: ProjectElementType.Divider,
        name: "Divider",
        x: r(24 + Math.floor(canvas.posterWidth * (0.05 + Math.random() * 0.05))),
        y: r(24 + Math.floor(canvas.posterHeight * (0.05 + Math.random() * 0.05))),
        width: r(canvas.posterWidth * 0.5),
        height: Math.max(1, r(canvas.posterWidth * 0.5 * 0.02)),
        config: {
          color: dividerStrokeColorForCanvas(canvas.backgroundColor),
          lineStyle: "solid",
          opacity: 100,
        },
      },
      {
        type: ProjectElementType.Text,
        name: "Text",
        x: r(160 * sx),
        y: r(795 * sy),
        width: r(580 * sx),
        height: r(120 * sy),
        config: {
          text: "A day written in the stars",
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: r(32 * fontScale),
          align: "center",
        },
      },
    ],
    canvas,
  );
}
