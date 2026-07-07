import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";

import { type ExportFontRegistry, getExportFontFace } from "../export-font-registry";
import { buildOutlinedTextLines, renderOutlinedText } from "../render-outlined-text";
import { escapeAttribute, escapeText, formatDateLabel, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

function renderDateFallback(element: RenderableElement): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#f8fafc"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Georgia"));
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = Number(element.config.fontWeight ?? 600);

  const formattedDate = formatDateLabel(
    stringifyConfigField(element.config.date, new Date().toISOString().slice(0, 10)),
    stringifyConfigField(element.config.format, "long"),
  );

  const x = element.x + element.width / 2;
  const y = element.y + fontSize;

  return `
    <text
      x="${x}"
      y="${y}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      font-weight="${fontWeight}"
      text-anchor="middle"
    >${escapeText(formattedDate)}</text>
  `.trim();
}

export function renderDate(element: RenderableElement, fonts: ExportFontRegistry): string {
  const color = stringifyConfigField(element.config.color, "#f8fafc");
  const fontFamily = stringifyConfigField(element.config.fontFamily, "Georgia");
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = Number(element.config.fontWeight ?? 600);
  const snappedWeight = snapGoogleFontWeight(fontFamily, fontWeight);
  const font = getExportFontFace(fonts, fontFamily, snappedWeight);

  const formattedDate = formatDateLabel(
    stringifyConfigField(element.config.date, new Date().toISOString().slice(0, 10)),
    stringifyConfigField(element.config.format, "long"),
  );

  const initialY = element.y + fontSize;

  if (!font) {
    return renderDateFallback(element);
  }

  return renderOutlinedText({
    align: "center",
    boxWidth: element.width,
    boxX: element.x,
    color,
    font,
    fontSize,
    letterSpacing: 0,
    lines: buildOutlinedTextLines([formattedDate], initialY, fontSize, undefined),
  });
}
