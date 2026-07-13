import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { formatCoordinatesDisplayLines } from "@/shared/lib/format-coordinates";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { resolveCoordinatesLocationDescription, resolveCoordinatesSource } from "@/shared/lib/star-map-data-source";
import { resolveTextLetterSpacingPx, textLineHeightPx } from "@/shared/lib/text-typography";

import { type ExportFontRegistry, getExportFontFace } from "../export-font-registry";
import { buildOutlinedTextLines, renderOutlinedText } from "../render-outlined-text";
import { resolveRenderableTextInitialBaselineY } from "../resolve-renderable-text-baseline";
import { escapeAttribute, escapeText, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";
import type { CoordinatesElement, EditorElement } from "@/entities/project";

function coordinatesLines(element: RenderableElement, elements: readonly EditorElement[]): string[] {
  const coordinatesElement = element as unknown as CoordinatesElement;
  const source = resolveCoordinatesSource(coordinatesElement, elements);

  return formatCoordinatesDisplayLines(
    source.lat,
    source.lon,
    coordinatesElement.config.format ?? "decimal",
    resolveCoordinatesLocationDescription(coordinatesElement, elements),
    coordinatesElement.config.locationSeparator,
    coordinatesElement.config.showLocation,
    coordinatesElement.config.showCoordinates,
  );
}

function renderCoordinatesFallback(element: RenderableElement, lines: string[]): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#e2e8f0"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Inter"));
  const fontSize = Number(element.config.fontSize ?? 28);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight ?? 400));
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);
  const lineStep = textLineHeightPx(fontSize, lineHeight);
  const { anchor, x } = getTextAnchor(element, align);
  const initialY = resolveRenderableTextInitialBaselineY(element, lines.length, fontSize, lineHeight);
  const letterSpacingAttr = letterSpacing !== 0 ? `\n      letter-spacing="${letterSpacing}"` : "";
  const fontWeightAttr = fontWeight !== 400 ? `\n      font-weight="${fontWeight}"` : "";

  return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="${anchor}"${letterSpacingAttr}${fontWeightAttr}
    >
      ${lines
        .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : lineStep}">${escapeText(line)}</tspan>`)
        .join("")}
    </text>
  `.trim();
}

export function renderCoordinates(
  element: RenderableElement,
  fonts: ExportFontRegistry,
  elements: readonly EditorElement[] = [],
): string {
  const lines = coordinatesLines(element, elements);
  const color = stringifyConfigField(element.config.color, "#e2e8f0");
  const fontFamily = stringifyConfigField(element.config.fontFamily, "Inter");
  const fontSize = Number(element.config.fontSize ?? 28);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight ?? 400));
  const snappedWeight = snapGoogleFontWeight(fontFamily, fontWeight);
  const font = getExportFontFace(fonts, fontFamily, snappedWeight);
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);
  const initialY = resolveRenderableTextInitialBaselineY(element, lines.length, fontSize, lineHeight);

  if (!font) {
    return renderCoordinatesFallback(element, lines);
  }

  return renderOutlinedText({
    align,
    boxWidth: element.width,
    boxX: element.x,
    color,
    font,
    fontSize,
    letterSpacing,
    lines: buildOutlinedTextLines(lines, initialY, fontSize, lineHeight),
  });
}
