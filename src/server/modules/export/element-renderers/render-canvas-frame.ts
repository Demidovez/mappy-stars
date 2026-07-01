import { escapeAttribute, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

export function renderCanvasFrame(element: RenderableElement): string {
  const pw = element.width;
  const ph = element.height;
  const strokeWidth = Number(element.config.strokeWidth ?? 4);
  const inset = Number(element.config.inset ?? 0);
  const borderRadius = Number(element.config.borderRadius ?? 0);
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#cbd5e1"));
  const sw = strokeWidth;
  const x = inset + sw / 2;
  const y = inset + sw / 2;
  const w = Math.max(0, pw - 2 * inset - sw);
  const h = Math.max(0, ph - 2 * inset - sw);
  const maxR = Math.max(0, Math.min(w, h) / 2);
  const rx = Math.min(borderRadius, maxR);

  return `
    <rect
      x="${x}"
      y="${y}"
      width="${w}"
      height="${h}"
      rx="${rx}"
      ry="${rx}"
      fill="none"
      stroke="${color}"
      stroke-width="${sw}"
    />
  `.trim();
}
