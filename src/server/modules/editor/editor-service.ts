import { randomUUID } from "node:crypto";

import { ProjectElementType } from "@/server/modules/common/enums";

import { getElementDefaults } from "./element-defaults";
import { normalizeConfig } from "./normalize-config";
import { clamp, normalizeColor } from "./normalize-primitives";
import {
  normalizePosterBackgroundImageVisible,
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  normalizePosterBackgroundUserImageId,
} from "./poster-background";
import { DEFAULT_NEW_PROJECT_POSTER_PX, POSTER_MAX_EDGE_PX, POSTER_MIN_EDGE_PX } from "./poster-dimensions";
import { buildStarterElementInputs } from "./starter-project-template";

import type { NormalizedElement, ProjectElementInput } from "./types";
import type { PosterBackground } from "@/entities/project/types";

export interface NormalizedPosterCanvas {
  background: PosterBackground;
  height: number;
  width: number;
}

/** @deprecated Use NormalizedPosterCanvas */
export type NormalizedCanvasSettings = NormalizedPosterCanvas;

/** Normalizes star-map element config (including `mapTheme`) for API and persistence. */
export function normalizeStarMapElementConfig(config: Record<string, unknown>): Record<string, unknown> {
  return normalizeConfig(ProjectElementType.StarMap, config, 1000, 1000, undefined);
}

export function normalizeDimensions(input: {
  height?: number;
  width?: number;
}): Pick<NormalizedPosterCanvas, "height" | "width"> {
  return {
    width: clamp(
      Math.round(input.width ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth),
      POSTER_MIN_EDGE_PX,
      POSTER_MAX_EDGE_PX,
    ),
    height: clamp(
      Math.round(input.height ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight),
      POSTER_MIN_EDGE_PX,
      POSTER_MAX_EDGE_PX,
    ),
  };
}

export function normalizeBackground(input: unknown): PosterBackground {
  const record = input && typeof input === "object" ? (input as Record<string, unknown>) : {};

  return {
    color: normalizeColor(record.color, "#ffffff"),
    imageId: normalizePosterBackgroundUserImageId(record.imageId),
    objectFit: normalizePosterBackgroundObjectFit(record.objectFit),
    objectPosition: normalizePosterBackgroundObjectPosition(record.objectPosition),
    imageVisible: normalizePosterBackgroundImageVisible(record.imageVisible),
  };
}

/** @deprecated Use normalizeDimensions + normalizeBackground */
export function normalizeCanvasSettings(input: {
  backgroundColor?: string;
  height?: number;
  posterBackgroundImageVisible?: unknown;
  posterBackgroundObjectFit?: unknown;
  posterBackgroundObjectPosition?: unknown;
  posterBackgroundUserImageId?: null | string;
  posterHeight?: number;
  posterWidth?: number;
  width?: number;
}): NormalizedPosterCanvas {
  const dimensions = normalizeDimensions({
    width: input.width ?? input.posterWidth,
    height: input.height ?? input.posterHeight,
  });

  return {
    ...dimensions,
    background: normalizeBackground({
      color: input.backgroundColor,
      imageId: input.posterBackgroundUserImageId,
      objectFit: input.posterBackgroundObjectFit,
      objectPosition: input.posterBackgroundObjectPosition,
      imageVisible: input.posterBackgroundImageVisible,
    }),
  };
}

/**
 * Persists element positions as sent by the client, including partial
 * off-canvas placement. Only rejects non-finite values and caps extremes.
 */
export function normalizeElements(
  elements: ProjectElementInput[],
  canvas?: NormalizedPosterCanvas,
): NormalizedElement[] {
  const posterW = canvas?.width ?? POSTER_MAX_EDGE_PX;
  const posterH = canvas?.height ?? POSTER_MAX_EDGE_PX;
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
      canvas?.background.color,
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

export function createStarterElements(canvas: NormalizedPosterCanvas): NormalizedElement[] {
  return normalizeElements(buildStarterElementInputs(canvas), canvas);
}
