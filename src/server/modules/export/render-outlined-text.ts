import { textLineHeightPx } from "@/shared/lib/text-typography";

import type opentype from "opentype.js";

export type OutlinedTextLineSpec = {
  baselineY: number;
  text: string;
};

export type RenderOutlinedTextOptions = {
  align: string;
  boxWidth: number;
  boxX: number;
  color: string;
  font: opentype.Font;
  fontSize: number;
  letterSpacing: number;
  lines: readonly OutlinedTextLineSpec[];
};

function measureLineWidth(font: opentype.Font, line: string, fontSize: number, letterSpacing: number): number {
  if (!line) {
    return 0;
  }

  let width = 0;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index] ?? "";

    width += font.getAdvanceWidth(char, fontSize);

    if (index < line.length - 1) {
      width += letterSpacing;
    }
  }

  return width;
}

function resolveLineStartX(align: string, anchorX: number, boxX: number, boxWidth: number, lineWidth: number): number {
  if (align === "right") {
    return anchorX - lineWidth;
  }

  if (align === "center" || align === "middle") {
    return anchorX - lineWidth / 2;
  }

  if (align === "justify") {
    return boxX;
  }

  return anchorX;
}

function resolveLineLetterSpacing(
  align: string,
  boxWidth: number,
  line: string,
  fontSize: number,
  letterSpacing: number,
  font: opentype.Font,
): number {
  if (align !== "justify" || line.length <= 1) {
    return letterSpacing;
  }

  const naturalWidth = measureLineWidth(font, line, fontSize, letterSpacing);
  const extraSpace = boxWidth - naturalWidth;

  if (extraSpace <= 0) {
    return letterSpacing;
  }

  return letterSpacing + extraSpace / (line.length - 1);
}

function buildLinePathData(
  font: opentype.Font,
  line: string,
  startX: number,
  baselineY: number,
  fontSize: number,
  letterSpacing: number,
): string {
  let cursorX = startX;

  const segments: string[] = [];

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index] ?? "";
    const glyphPath = font.getPath(char, cursorX, baselineY, fontSize);

    segments.push(glyphPath.toPathData(2));
    cursorX += font.getAdvanceWidth(char, fontSize) + letterSpacing;
  }

  return segments.join(" ");
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function renderOutlinedText({
  align,
  boxWidth,
  boxX,
  color,
  font,
  fontSize,
  letterSpacing,
  lines,
}: RenderOutlinedTextOptions): string {
  const anchorX =
    align === "right" ? boxX + boxWidth : align === "left" || align === "justify" ? boxX : boxX + boxWidth / 2;

  const pathData = lines
    .map(({ baselineY, text }) => {
      const resolvedLetterSpacing = resolveLineLetterSpacing(align, boxWidth, text, fontSize, letterSpacing, font);
      const lineWidth = measureLineWidth(font, text, fontSize, resolvedLetterSpacing);
      const startX = resolveLineStartX(align, anchorX, boxX, boxWidth, lineWidth);

      return buildLinePathData(font, text, startX, baselineY, fontSize, resolvedLetterSpacing);
    })
    .filter(Boolean)
    .join(" ");

  if (!pathData.trim()) {
    return "";
  }

  return `<path d="${pathData}" fill="${escapeAttribute(color)}" />`;
}

export function buildOutlinedTextLines(
  lines: readonly string[],
  startBaselineY: number,
  fontSize: number,
  lineHeight: number | undefined,
): OutlinedTextLineSpec[] {
  const lineStep = textLineHeightPx(fontSize, lineHeight);

  return lines.map((text, index) => ({
    baselineY: startBaselineY + index * lineStep,
    text,
  }));
}
