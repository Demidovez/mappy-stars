import { coerceCanvasFrameType, isCanvasFrameNineSliceType } from "@/shared/lib/canvas-frame-type";
import { coerceDividerType } from "@/shared/lib/divider-type";
import { POSTER_FORMAT_BASES, POSTER_PRESET_CUSTOM_ID, type PosterFormatBaseId } from "@/shared/lib/poster-print";
import { coerceStarMapShape } from "@/shared/lib/star-map-config";
import { resolveRenderableStarMapCustomFrame } from "@/shared/lib/star-map-frame/catalog";
import { coerceStarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";

export type ExportFormat = "pdf" | "png";

export type PosterSizePresetId = PosterFormatBaseId | typeof POSTER_PRESET_CUSTOM_ID;

/** Minimum credits debited for a poster export (PNG, A4/A5). */
export const EXPORT_BASE_CREDIT_COST = 200;

export const DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON = 20;

export const CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON = 40;

export const STAR_MAP_CUSTOM_FRAME_EXPORT_ADDON = 50;

export const EXPORT_FORMAT_ADDONS: Record<ExportFormat, number> = {
  png: 0,
  pdf: 30,
};

export const EXPORT_POSTER_SIZE_ADDONS: Record<PosterSizePresetId, number> = {
  a5: 0,
  a4: 0,
  a3: 10,
  a2: 20,
  a1: 30,
  a0: 40,
  custom: 50,
};

const POSTER_SIZE_PRESET_IDS = [...POSTER_FORMAT_BASES.map((spec) => spec.id), POSTER_PRESET_CUSTOM_ID] as const;

export function isPosterSizePresetId(value: string): value is PosterSizePresetId {
  return (POSTER_SIZE_PRESET_IDS as readonly string[]).includes(value);
}

export function normalizePosterSizePresetId(value: unknown, fallback: PosterSizePresetId = "a4"): PosterSizePresetId {
  return typeof value === "string" && isPosterSizePresetId(value) ? value : fallback;
}

export function getExportPosterSizeAddon(posterSizePresetId: PosterSizePresetId): number {
  return EXPORT_POSTER_SIZE_ADDONS[posterSizePresetId];
}

export function getExportFormatAddon(format: ExportFormat): number {
  return EXPORT_FORMAT_ADDONS[format];
}

export function projectUsesDividerCustomShape(elements: ReadonlyArray<{ config: unknown; type: string }>): boolean {
  return elements.some((element) => {
    if (element.type !== "divider") {
      return false;
    }

    const config =
      element.config && typeof element.config === "object" ? (element.config as Record<string, unknown>) : {};

    return coerceDividerType(config.type) === "custom-shape";
  });
}

export function projectUsesCanvasFrameNineSlice(elements: ReadonlyArray<{ config: unknown; type: string }>): boolean {
  return elements.some((element) => {
    if (element.type !== "canvas-frame") {
      return false;
    }

    const config =
      element.config && typeof element.config === "object" ? (element.config as Record<string, unknown>) : {};

    return isCanvasFrameNineSliceType(coerceCanvasFrameType(config.type));
  });
}

/**
 * Charged only when a custom star-map frame actually renders: type is `custom`, the frame id
 * exists in the catalog AND it supports the element's current shape (an incompatible frame is
 * kept in the config but hidden — and must not be billed). Ignores `visible`, consistent with
 * the divider/canvas-frame detectors above.
 */
export function projectUsesStarMapCustomFrame(elements: ReadonlyArray<{ config: unknown; type: string }>): boolean {
  return elements.some((element) => {
    if (element.type !== "star-map") {
      return false;
    }

    const config =
      element.config && typeof element.config === "object" ? (element.config as Record<string, unknown>) : {};

    const frame = coerceStarMapFrameConfig(config.frame);

    return resolveRenderableStarMapCustomFrame(frame, coerceStarMapShape(config.shape)) !== null;
  });
}

export function getDividerCustomShapeExportAddon(usesCustomShape: boolean): number {
  return usesCustomShape ? DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON : 0;
}

export function getCanvasFrameNineSliceExportAddon(usesNineSlice: boolean): number {
  return usesNineSlice ? CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON : 0;
}

export function getStarMapCustomFrameExportAddon(usesCustomFrame: boolean): number {
  return usesCustomFrame ? STAR_MAP_CUSTOM_FRAME_EXPORT_ADDON : 0;
}

export function getExportBaseCreditCost(
  posterSizePresetId: PosterSizePresetId,
  usesDividerCustomShape = false,
  usesCanvasFrameNineSlice = false,
  usesStarMapCustomFrame = false,
): number {
  return (
    EXPORT_BASE_CREDIT_COST +
    getExportPosterSizeAddon(posterSizePresetId) +
    getDividerCustomShapeExportAddon(usesDividerCustomShape) +
    getCanvasFrameNineSliceExportAddon(usesCanvasFrameNineSlice) +
    getStarMapCustomFrameExportAddon(usesStarMapCustomFrame)
  );
}

export function calculateExportCreditCost(params: {
  format: ExportFormat;
  posterSizePresetId: PosterSizePresetId;
  usesCanvasFrameNineSlice?: boolean;
  usesDividerCustomShape?: boolean;
  usesStarMapCustomFrame?: boolean;
}): number {
  return (
    getExportBaseCreditCost(
      params.posterSizePresetId,
      params.usesDividerCustomShape ?? false,
      params.usesCanvasFrameNineSlice ?? false,
      params.usesStarMapCustomFrame ?? false,
    ) + getExportFormatAddon(params.format)
  );
}
