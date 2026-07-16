import { isValidAppwriteId } from "@/server/http/uuid";
import { ProjectElementType } from "@/server/modules/common/enums";
import { mergeStarMapThemeDefaults } from "@/server/modules/map-theme/merge-defaults";
import {
  coerceCanvasFramePattern,
  coerceCanvasFrameType,
  DEFAULT_CANVAS_FRAME_PATTERN,
  isCanvasFrameNineSliceType,
  normalizeCanvasFrameBorderRadiusPercent,
  normalizeDottedCanvasFramePattern,
} from "@/shared/lib/canvas-frame-type";
import { coerceCoordinateInputFormat } from "@/shared/lib/coordinate-input-format";
import { coerceDividerCustomShape } from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType } from "@/shared/lib/divider-type";
import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { coerceCoordinateFormat, coerceLocationDescriptionSeparator } from "@/shared/lib/format-coordinates";
import { coerceFrameShapeSource } from "@/shared/lib/frame-shape/source";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { coerceStarMapShape, STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";
import { coerceDateTimeSeparator } from "@/shared/lib/star-map-data-source";
import { coerceStarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";
import { DEFAULT_TEXT_VERTICAL_ALIGN } from "@/shared/lib/text-typography";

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

function normalizeStarMapConfigFields(
  config: Record<string, unknown>,
  posterBackgroundColor?: string,
): Record<string, unknown> {
  const { mapBackground: defaultMapBg, starColor: defaultStarColor } =
    starMapContrastColorsFromPosterBackground(posterBackgroundColor);

  const starColor = normalizeColor(config.starColor, defaultStarColor);
  const backgroundColor = normalizeColor(config.backgroundColor, defaultMapBg);
  const width = clamp(Math.round(numOr(config.width, STAR_MAP_DEFAULTS.width)), 100, 120_000);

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
    lang: STAR_MAP_DEFAULTS.lang,
    locationLabel: strOr(config.locationLabel, "").trim().slice(0, 100),
    coordinateInputFormat: coerceCoordinateInputFormat(config.coordinateInputFormat),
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
    width,
    frame: coerceStarMapFrameConfig(config.frame, { fallbackColor: starColor, mapWidth: width }),
    mapTheme,
  };
}

function normalizeTextAlign(align: unknown): "center" | "justify" | "left" | "right" {
  return align === "left" || align === "right" || align === "justify" ? align : "center";
}

function normalizeTextVerticalAlign(verticalAlign: unknown): "bottom" | "middle" | "top" {
  return verticalAlign === "middle" || verticalAlign === "bottom" ? verticalAlign : DEFAULT_TEXT_VERTICAL_ALIGN;
}

function normalizeStarMapSourceElementId(value: unknown): null | string {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeSharedTypographyFields(
  config: Record<string, unknown>,
  options: {
    defaultColor: string;
    defaultFontFamily: string;
    defaultFontSize: number;
    defaultFontWeight: number;
  },
) {
  const letterSpacing = numOr(config.letterSpacing, 0);
  const lineHeight = numOr(config.lineHeight, 1.2);
  const fontFamily = strOr(config.fontFamily, options.defaultFontFamily);

  const fontWeight = snapGoogleFontWeight(
    fontFamily,
    normalizeTextFontWeight(numOr(config.fontWeight, options.defaultFontWeight)),
  );

  return {
    color: normalizeColor(config.color, options.defaultColor),
    fontFamily,
    fontSize: clamp(numOr(config.fontSize, options.defaultFontSize), 12, 400),
    fontWeight,
    align: normalizeTextAlign(config.align),
    letterSpacing: Number.isFinite(letterSpacing) ? clamp(letterSpacing, -200, 400) : 0,
    lineHeight: Number.isFinite(lineHeight) && lineHeight > 0 ? clamp(lineHeight, 0.5, 5) : 1.2,
    verticalAlign: normalizeTextVerticalAlign(config.verticalAlign),
  };
}

function normalizeDateConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  return {
    date: normalizeDate(config.date),
    format: strOr(config.format, "long"),
    dateTimeSeparator: coerceDateTimeSeparator(config.dateTimeSeparator),
    showDate: boolOr(config.showDate, true),
    showTime: boolOr(config.showTime, true),
    starMapSourceElementId: normalizeStarMapSourceElementId(config.starMapSourceElementId),
    ...normalizeSharedTypographyFields(config, {
      defaultColor: "#f8fafc",
      defaultFontFamily: "Georgia",
      defaultFontSize: 34,
      defaultFontWeight: 600,
    }),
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
  const frameType = coerceCanvasFrameType(config.type);

  const borderRadius = isCanvasFrameNineSliceType(frameType)
    ? 0
    : normalizeCanvasFrameBorderRadiusPercent(
        config.borderRadius,
        posterW,
        posterH,
        inset,
        strokeWidth,
        config.borderRadiusUnit,
      );

  const defaultColor = dividerStrokeColorForCanvas(posterBgHex);
  const coercedPattern = coerceCanvasFramePattern(config.pattern ?? DEFAULT_CANVAS_FRAME_PATTERN);
  const pattern = frameType === "dotted" ? normalizeDottedCanvasFramePattern(coercedPattern) : coercedPattern;

  const base = {
    color: normalizeColor(config.color, defaultColor),
    strokeWidth,
    inset,
    borderRadius,
    ...(isCanvasFrameNineSliceType(frameType) ? {} : { borderRadiusUnit: "percent" as const }),
    type: frameType,
    opacity: clamp(numOr(config.opacity, 100), 0, 100),
    pattern,
  };

  if (!isCanvasFrameNineSliceType(frameType)) {
    return base;
  }

  return {
    ...base,
    nineSlice: coerceFrameShapeSource(config.nineSlice),
  };
}

function normalizeCoordinatesConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  const lat = numOr(config.lat, 55.7558);
  const lon = numOr(config.lon, 37.6173);
  const locationDescription = strOr(config.locationDescription, "").trim().slice(0, 100);

  return {
    lat: Number.isFinite(lat) ? lat : 55.7558,
    lon: Number.isFinite(lon) ? lon : 37.6173,
    format: coerceCoordinateFormat(config.format),
    locationDescription,
    locationSeparator: coerceLocationDescriptionSeparator(config.locationSeparator),
    showCoordinates: boolOr(config.showCoordinates, true),
    showLocation: boolOr(config.showLocation, true),
    useStarMapLocationLabel: boolOr(config.useStarMapLocationLabel, false),
    starMapSourceElementId: normalizeStarMapSourceElementId(config.starMapSourceElementId),
    ...normalizeSharedTypographyFields(config, {
      defaultColor: "#e2e8f0",
      defaultFontFamily: "Inter",
      defaultFontSize: 28,
      defaultFontWeight: 400,
    }),
  };
}

function normalizeTextConfigFields(config: Record<string, unknown>): Record<string, unknown> {
  return {
    text: strOr(config.text, "A day written in the stars"),
    ...normalizeSharedTypographyFields(config, {
      defaultColor: "#e2e8f0",
      defaultFontFamily: "Inter",
      defaultFontSize: 32,
      defaultFontWeight: 400,
    }),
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
