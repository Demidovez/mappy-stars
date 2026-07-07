import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { resolveTextLetterSpacingPx, textLineHeightPx } from "@/shared/lib/text-typography";

import { type ExportFontRegistry, getExportFontFace } from "../export-font-registry";
import { buildOutlinedTextLines, renderOutlinedText } from "../render-outlined-text";
import { resolveRenderableTextInitialBaselineY } from "../resolve-renderable-text-baseline";
import { escapeAttribute, escapeText, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

function renderTextFallback(element: RenderableElement): string {
  const text = stringifyConfigField(element.config.text, "");
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#e2e8f0"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Inter"));
  const fontSize = Number(element.config.fontSize ?? 32);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight));
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);
  const lineStep = textLineHeightPx(fontSize, lineHeight);
  const lines = text.split("\n").slice(0, 4);
  const initialY = resolveRenderableTextInitialBaselineY(element, lines.length, fontSize, lineHeight);
  const letterSpacingAttr = letterSpacing !== 0 ? `\n      letter-spacing="${letterSpacing}"` : "";
  const fontWeightAttr = fontWeight !== 400 ? `\n      font-weight="${fontWeight}"` : "";

  if (align === "justify") {
    const x = element.x;

    return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="start"${letterSpacingAttr}${fontWeightAttr}
    >
      ${lines
        .map(
          (line, index) =>
            `<tspan x="${x}" dy="${index === 0 ? 0 : lineStep}" textLength="${element.width}" lengthAdjust="spacingAndGlyphs">${escapeText(line)}</tspan>`,
        )
        .join("")}
    </text>
  `.trim();
  }

  const { anchor, x } = getTextAnchor(element, align);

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

export function renderText(element: RenderableElement, fonts: ExportFontRegistry): string {
  const text = stringifyConfigField(element.config.text, "");
  const color = stringifyConfigField(element.config.color, "#e2e8f0");
  const fontFamily = stringifyConfigField(element.config.fontFamily, "Inter");
  const fontSize = Number(element.config.fontSize ?? 32);
  const fontWeight = normalizeTextFontWeight(Number(element.config.fontWeight));
  const snappedWeight = snapGoogleFontWeight(fontFamily, fontWeight);
  const font = getExportFontFace(fonts, fontFamily, snappedWeight);
  const align = stringifyConfigField(element.config.align, "center");
  const letterSpacing = resolveTextLetterSpacingPx(Number(element.config.letterSpacing));
  const lineHeight = Number(element.config.lineHeight);
  const lines = text.split("\n").slice(0, 4);
  const initialY = resolveRenderableTextInitialBaselineY(element, lines.length, fontSize, lineHeight);

  if (!font) {
    return renderTextFallback(element);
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
