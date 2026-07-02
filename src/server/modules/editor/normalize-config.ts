import { isValidAppwriteId } from "@/server/http/uuid";
import { ProjectElementType } from "@/server/modules/common/enums";
import { mergeStarMapThemeDefaults } from "@/server/modules/map-theme/merge-defaults";
import { coerceDividerCustomShape } from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType } from "@/shared/lib/divider-type";

import { dividerStrokeColorForCanvas, starMapContrastColorsFromPosterBackground } from "./contrast-colors";
import {
  boolOr,
  clamp,
  isPresentFiniteNumber,
  normalizeColor,
  normalizeDate,
  numOr,
  strOr,
} from "./normalize-primitives";
import { normalizePosterBackgroundObjectFit, normalizePosterBackgroundObjectPosition } from "./poster-background";
import { normalizeMapRingFrames } from "./ring-frames";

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
  const dividerType = coerceDividerType(config.type);

  const base = {
    color: normalizeColor(config.color, "#000000"),
    type: dividerType,
    opacity: clamp(numOr(config.opacity, 100), 0, 100),
    pattern: coerceDividerPattern(config.pattern),
  };

  if (dividerType !== "custom-shape") {
    return base;
  }

  return {
    ...base,
    customShape: coerceDividerCustomShape(config.customShape),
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

  return {
    userImageId: isValidAppwriteId(rawId) ? rawId : "",
    objectFit: normalizePosterBackgroundObjectFit(config.objectFit),
    objectPosition: normalizePosterBackgroundObjectPosition(config.objectPosition),
  };
}

export function normalizeConfig(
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
