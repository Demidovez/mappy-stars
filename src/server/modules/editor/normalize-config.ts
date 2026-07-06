import { isValidAppwriteId } from "@/server/http/uuid";
import { ProjectElementType } from "@/server/modules/common/enums";
import { mergeStarMapThemeDefaults } from "@/server/modules/map-theme/merge-defaults";
import { coerceDividerCustomShape } from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType } from "@/shared/lib/divider-type";
import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { coerceStarMapShape, STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";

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
    time: strOr(config.time, STAR_MAP_DEFAULTS.time),
    lat: numOr(config.lat, STAR_MAP_DEFAULTS.lat),
    lon: numOr(config.lon, STAR_MAP_DEFAULTS.lon),
    lang: strOr(config.lang, STAR_MAP_DEFAULTS.lang),
    showEquatorialLine: boolOr(config.showEquatorialLine, STAR_MAP_DEFAULTS.showEquatorialLine),
    showGalacticPlane: STAR_MAP_DEFAULTS.showGalacticPlane,
    showEclipticLine: STAR_MAP_DEFAULTS.showEclipticLine,
    showSupergalacticPlane: STAR_MAP_DEFAULTS.showSupergalacticPlane,
    showMilkyWay: boolOr(config.showMilkyWay, STAR_MAP_DEFAULTS.showMilkyWay),
    showGrid: boolOr(config.showGrid, STAR_MAP_DEFAULTS.showGrid),
    showPlanets: boolOr(config.showPlanets, STAR_MAP_DEFAULTS.showPlanets),
    showStars: boolOr(config.showStars, STAR_MAP_DEFAULTS.showStars),
    showStarNames: boolOr(config.showStarNames, STAR_MAP_DEFAULTS.showStarNames),
    showPlanetNames: boolOr(config.showPlanetNames, STAR_MAP_DEFAULTS.showPlanetNames),
    showDSOs: boolOr(config.showDSOs, STAR_MAP_DEFAULTS.showDSOs),
    showDSONames: boolOr(config.showDSONames, STAR_MAP_DEFAULTS.showDSONames),
    showConstellationLines: boolOr(config.showConstellationLines, STAR_MAP_DEFAULTS.showConstellationLines),
    showConstellationNames: boolOr(config.showConstellationNames, STAR_MAP_DEFAULTS.showConstellationNames),
    showConstellationBoundaries: boolOr(
      config.showConstellationBoundaries,
      STAR_MAP_DEFAULTS.showConstellationBoundaries,
    ),
    shape: coerceStarMapShape(config.shape),
    starColor,
    backgroundColor,
    useSpectralColors: STAR_MAP_DEFAULTS.useSpectralColors,
    timezone: numOr(config.timezone, STAR_MAP_DEFAULTS.timezone),
    width: clamp(Math.round(numOr(config.width, STAR_MAP_DEFAULTS.width)), 100, 120_000),
    mapRingFrames: normalizeMapRingFrames(config.mapRingFrames),
    mapTheme,
  };
}

function normalizeDateConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  const fontFamily = strOr(config.fontFamily, "Georgia");
  const fontWeight = snapGoogleFontWeight(fontFamily, clamp(numOr(config.fontWeight, 600), 300, 900));

  return {
    date: normalizeDate(config.date),
    format: strOr(config.format, "long"),
    color: normalizeColor(config.color, "#f8fafc"),
    fontFamily,
    fontSize: clamp(numOr(config.fontSize, 34), 12, 400),
    fontWeight,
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
  const letterSpacing = numOr(config.letterSpacing, 0);
  const lineHeight = numOr(config.lineHeight, 1.2);
  const fontFamily = strOr(config.fontFamily, "Inter");
  const fontWeight = snapGoogleFontWeight(fontFamily, normalizeTextFontWeight(numOr(config.fontWeight, 400)));

  return {
    text: strOr(config.text, "A day written in the stars"),
    color: normalizeColor(config.color, "#e2e8f0"),
    fontFamily,
    fontSize: clamp(numOr(config.fontSize, 32), 12, 400),
    fontWeight,
    align: config.align === "left" || config.align === "right" || config.align === "justify" ? config.align : "center",
    letterSpacing: Number.isFinite(letterSpacing) ? clamp(letterSpacing, -200, 400) : 0,
    lineHeight: Number.isFinite(lineHeight) && lineHeight > 0 ? clamp(lineHeight, 0.5, 5) : 1.2,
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
