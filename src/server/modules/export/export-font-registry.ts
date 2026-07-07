import type opentype from "opentype.js";

export type ExportFontRegistry = Map<string, opentype.Font>;

export function exportFontRegistryKey(family: string, fontWeight: number): string {
  return `${family.trim()}\0${fontWeight}`;
}

export function getExportFontFace(
  registry: ExportFontRegistry,
  family: string,
  fontWeight: number,
): opentype.Font | undefined {
  return registry.get(exportFontRegistryKey(family, fontWeight));
}
