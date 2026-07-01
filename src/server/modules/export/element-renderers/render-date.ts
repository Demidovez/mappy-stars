import { escapeAttribute, escapeText, formatDateLabel, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

export function renderDate(element: RenderableElement): string {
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
