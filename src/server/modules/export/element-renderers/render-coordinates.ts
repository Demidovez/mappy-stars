import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";

import { type ExportFontRegistry, getExportFontFace } from "../export-font-registry";
import { buildOutlinedTextLines, renderOutlinedText } from "../render-outlined-text";
import { escapeAttribute, escapeText, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

function renderCoordinatesFallback(element: RenderableElement): string {
  const lat = Number(element.config.lat ?? 0);
  const lon = Number(element.config.lon ?? 0);

  const lines = [
    `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`,
    `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? "E" : "W"}`,
  ];

  const color = escapeAttribute(stringifyConfigField(element.config.color, "#e2e8f0"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Inter"));
  const fontSize = Number(element.config.fontSize ?? 28);
  const align = stringifyConfigField(element.config.align, "center");
  const { anchor, x } = getTextAnchor(element, align);
  const initialY = element.y + fontSize;

  return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="${anchor}"
    >
      ${lines
        .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}">${escapeText(line)}</tspan>`)
        .join("")}
    </text>
  `.trim();
}

export function renderCoordinates(element: RenderableElement, fonts: ExportFontRegistry): string {
  const lat = Number(element.config.lat ?? 0);
  const lon = Number(element.config.lon ?? 0);

  const lines = [
    `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`,
    `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? "E" : "W"}`,
  ];

  const color = stringifyConfigField(element.config.color, "#e2e8f0");
  const fontFamily = stringifyConfigField(element.config.fontFamily, "Inter");
  const fontSize = Number(element.config.fontSize ?? 28);
  const snappedWeight = snapGoogleFontWeight(fontFamily, 400);
  const font = getExportFontFace(fonts, fontFamily, snappedWeight);
  const align = stringifyConfigField(element.config.align, "center");
  const initialY = element.y + fontSize;

  if (!font) {
    return renderCoordinatesFallback(element);
  }

  return renderOutlinedText({
    align,
    boxWidth: element.width,
    boxX: element.x,
    color,
    font,
    fontSize,
    letterSpacing: 0,
    lines: buildOutlinedTextLines(lines, initialY, fontSize, 1.2),
  });
}
