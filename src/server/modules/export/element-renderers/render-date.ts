import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { resolveTextLetterSpacingPx } from "@/shared/lib/text-typography";

import { type ExportFontRegistry, getExportFontFace } from "../export-font-registry";
import { buildOutlinedTextLines, renderOutlinedText } from "../render-outlined-text";
import { resolveRenderableTextInitialBaselineY } from "../resolve-renderable-text-baseline";
import { escapeAttribute, escapeText, formatDateLabel, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

function renderDateFallback(element: RenderableElement): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#f8fafc"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Georgia"));
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight ?? 600));
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);

  const formattedDate = formatDateLabel(
    stringifyConfigField(element.config.date, new Date().toISOString().slice(0, 10)),
    stringifyConfigField(element.config.format, "long"),
  );

  const initialY = resolveRenderableTextInitialBaselineY(element, 1, fontSize, lineHeight);
  const letterSpacingAttr = letterSpacing !== 0 ? `\n      letter-spacing="${letterSpacing}"` : "";
  const fontWeightAttr = fontWeight !== 400 ? `\n      font-weight="${fontWeight}"` : "";
  const { anchor, x } = getTextAnchor(element, align);

  return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="${anchor}"${letterSpacingAttr}${fontWeightAttr}
    >${escapeText(formattedDate)}</text>
  `.trim();
}

export function renderDate(element: RenderableElement, fonts: ExportFontRegistry): string {
  const color = stringifyConfigField(element.config.color, "#f8fafc");
  const fontFamily = stringifyConfigField(element.config.fontFamily, "Georgia");
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight ?? 600));
  const snappedWeight = snapGoogleFontWeight(fontFamily, fontWeight);
  const font = getExportFontFace(fonts, fontFamily, snappedWeight);
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);

  const formattedDate = formatDateLabel(
    stringifyConfigField(element.config.date, new Date().toISOString().slice(0, 10)),
    stringifyConfigField(element.config.format, "long"),
  );

  const initialY = resolveRenderableTextInitialBaselineY(element, 1, fontSize, lineHeight);

  if (!font) {
    return renderDateFallback(element);
  }

  return renderOutlinedText({
    align,
    boxWidth: element.width,
    boxX: element.x,
    color,
    font,
    fontSize,
    letterSpacing,
    lines: buildOutlinedTextLines([formattedDate], initialY, fontSize, lineHeight),
  });
}
