import { POSTER_FORMAT_BASES, POSTER_PRESET_CUSTOM_ID, type PosterFormatBaseId } from "@/shared/lib/poster-print";

export type ExportFormat = "pdf" | "png";

export type PosterSizePresetId = PosterFormatBaseId | typeof POSTER_PRESET_CUSTOM_ID;

/** Minimum credits debited for a poster export (PNG, A4/A5). */
export const EXPORT_BASE_CREDIT_COST = 200;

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

export function getExportBaseCreditCost(posterSizePresetId: PosterSizePresetId): number {
  return EXPORT_BASE_CREDIT_COST + getExportPosterSizeAddon(posterSizePresetId);
}

export function calculateExportCreditCost(params: {
  format: ExportFormat;
  posterSizePresetId: PosterSizePresetId;
}): number {
  return getExportBaseCreditCost(params.posterSizePresetId) + getExportFormatAddon(params.format);
}
