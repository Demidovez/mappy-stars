import { randomUUID } from "node:crypto";

import { ProjectElementType } from "@/server/modules/common/enums";
import { mergeStarMapThemeDefaults } from "@/server/modules/map-theme/merge-defaults";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-line-style";

import { dividerStrokeColorForCanvas, starMapContrastColorsFromPosterBackground } from "./contrast-colors";
import { getElementDefaults } from "./element-defaults";
import { normalizeConfig } from "./normalize-config";
import { clamp, normalizeColor } from "./normalize-primitives";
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
          pattern: { ...DEFAULT_DIVIDER_PATTERN },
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
