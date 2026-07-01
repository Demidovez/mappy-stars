import { escapeAttribute, escapeText, getTextAnchor, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

export function renderCoordinates(element: RenderableElement): string {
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
