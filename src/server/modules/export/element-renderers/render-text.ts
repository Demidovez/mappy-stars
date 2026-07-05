import { escapeAttribute, escapeText, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

export function renderText(element: RenderableElement): string {
  const text = stringifyConfigField(element.config.text, "");
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#e2e8f0"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Inter"));
  const fontSize = Number(element.config.fontSize ?? 32);
  const align = stringifyConfigField(element.config.align, "center");
  const lines = text.split("\n").slice(0, 4);
  const initialY = element.y + fontSize;

  if (align === "justify") {
    const x = element.x;

    return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="start"
    >
      ${lines
        .map(
          (line, index) =>
            `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}" textLength="${element.width}" lengthAdjust="spacingAndGlyphs">${escapeText(line)}</tspan>`,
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
      text-anchor="${anchor}"
    >
      ${lines
        .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}">${escapeText(line)}</tspan>`)
        .join("")}
    </text>
  `.trim();
}
