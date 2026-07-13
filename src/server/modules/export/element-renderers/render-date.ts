import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { coerceDateTimeSeparator, formatStarMapDateTime, resolveDateSource } from "@/shared/lib/star-map-data-source";
import { resolveTextLetterSpacingPx } from "@/shared/lib/text-typography";

import { type ExportFontRegistry, getExportFontFace } from "../export-font-registry";
import { buildOutlinedTextLines, renderOutlinedText } from "../render-outlined-text";
import { resolveRenderableTextInitialBaselineY } from "../resolve-renderable-text-baseline";
import { escapeAttribute, escapeText, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";
import type { DateElement, EditorElement } from "@/entities/project";

function renderDateFallback(element: RenderableElement, formattedDate: string): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#f8fafc"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Georgia"));
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight ?? 600));
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);
  const resolvedLineHeight = Number.isFinite(lineHeight) ? lineHeight : 1.2;
  const lines = formattedDate.split("\n");
  const initialY = resolveRenderableTextInitialBaselineY(element, lines.length, fontSize, resolvedLineHeight);
  const letterSpacingAttr = letterSpacing !== 0 ? `\n      letter-spacing="${letterSpacing}"` : "";
  const fontWeightAttr = fontWeight !== 400 ? `\n      font-weight="${fontWeight}"` : "";
  const { anchor, x } = getTextAnchor(element, align);

  return lines
    .map((line, index) =>
      `
        <text
          x="${x}"
          y="${initialY + index * fontSize * resolvedLineHeight}"
          fill="${color}"
          font-size="${fontSize}"
          font-family="${fontFamily}"
          text-anchor="${anchor}"${letterSpacingAttr}${fontWeightAttr}
        >${escapeText(line)}</text>
      `.trim(),
    )
    .join("\n");
}

export function renderDate(
  element: RenderableElement,
  fonts: ExportFontRegistry,
  elements: readonly EditorElement[] = [],
): string {
  const color = stringifyConfigField(element.config.color, "#f8fafc");
  const fontFamily = stringifyConfigField(element.config.fontFamily, "Georgia");
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight ?? 600));
  const snappedWeight = snapGoogleFontWeight(fontFamily, fontWeight);
  const font = getExportFontFace(fonts, fontFamily, snappedWeight);
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);
  const resolvedLineHeight = Number.isFinite(lineHeight) ? lineHeight : 1.2;
  const source = resolveDateSource(element as unknown as DateElement, elements);

  const formattedDate = formatStarMapDateTime(
    source.date,
    stringifyConfigField(element.config.format, "long") as DateElement["config"]["format"],
    source.time,
    {
      dateTimeSeparator: coerceDateTimeSeparator(element.config.dateTimeSeparator),
      showDate: element.config.showDate !== false,
      showTime: element.config.showTime !== false,
    },
  );

  const lines = formattedDate.split("\n");
  const initialY = resolveRenderableTextInitialBaselineY(element, lines.length, fontSize, resolvedLineHeight);

  if (!font) {
    return renderDateFallback(element, formattedDate);
  }

  return renderOutlinedText({
    align,
    boxWidth: element.width,
    boxX: element.x,
    color,
    font,
    fontSize,
    letterSpacing,
    lines: buildOutlinedTextLines(lines, initialY, fontSize, resolvedLineHeight),
  });
}
