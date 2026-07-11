import {
  buildCanvasFrameLineSpec,
  canvasFrameLineSpecToSvg,
  coerceCanvasFramePattern,
  coerceCanvasFrameType,
  isCanvasFrameNineSliceType,
} from "@/shared/lib/canvas-frame-type";
import { buildFrameShapeSvg } from "@/shared/lib/frame-shape/build-frame-shape-svg";
import { findFrameShape, FRAME_SHAPES } from "@/shared/lib/frame-shape/catalog";
import { coerceFrameShapeSource } from "@/shared/lib/frame-shape/source";

import { readFrameShapeSvgFile } from "../frame-shape-assets";
import { clampOpacity, escapeAttribute, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

function renderMissingFramePlaceholder(posterWidth: number, posterHeight: number): string {
  return `
    <rect
      x="0"
      y="0"
      width="${posterWidth}"
      height="${posterHeight}"
      fill="#1e293b"
      opacity="0.35"
    />
  `.trim();
}

export async function renderCanvasFrame(element: RenderableElement): Promise<string> {
  const pw = element.width;
  const ph = element.height;
  const strokeWidth = Number(element.config.strokeWidth ?? 4);
  const inset = Number(element.config.inset ?? 0);
  const borderRadius = Number(element.config.borderRadius ?? 0);
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#cbd5e1"));
  const opacityPercent = Math.min(100, Math.max(0, Number(element.config.opacity ?? 100)));
  const opacity = clampOpacity(opacityPercent);
  const frameType = coerceCanvasFrameType(element.config.type);

  if (isCanvasFrameNineSliceType(frameType)) {
    const source = coerceFrameShapeSource(element.config.nineSlice);
    const shape = findFrameShape(source.builtinId) ?? FRAME_SHAPES[0];

    if (!shape) {
      return renderMissingFramePlaceholder(pw, ph);
    }

    const rawSvg = await readFrameShapeSvgFile(shape.fileName);

    if (!rawSvg) {
      return renderMissingFramePlaceholder(pw, ph);
    }

    return buildFrameShapeSvg({
      rawSvg,
      slice: shape.slice,
      posterWidth: pw,
      posterHeight: ph,
      inset,
      color,
      opacityPercent,
    });
  }

  const spec = buildCanvasFrameLineSpec(
    pw,
    ph,
    frameType,
    inset,
    strokeWidth,
    borderRadius,
    coerceCanvasFramePattern(element.config.pattern),
  );

  return canvasFrameLineSpecToSvg(spec, color, opacity);
}
