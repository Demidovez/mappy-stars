import * as userImagesService from "@/server/modules/user-images/user-images-service";
import {
  buildCanvasFrameLineSpec,
  canvasFrameLineSpecToSvg,
  coerceCanvasFramePattern,
  coerceCanvasFrameType,
  isCanvasFrameNineSliceType,
} from "@/shared/lib/canvas-frame-type";
import { buildCanvasFrameNineSliceMarkup } from "@/shared/lib/frame-nine-slice/build-nine-slice-markup";
import {
  coerceFrameNineSliceSource,
  resolveFrameNineSliceSlice,
  resolveFrameNineSliceSourceSize,
  resolveFrameNineSliceTileMode,
} from "@/shared/lib/frame-nine-slice/source";
import { tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";

import { readBuiltinFrameShapeSvg } from "../frame-shape-assets";
import { clampOpacity, escapeAttribute, stringifyConfigField } from "../svg-helpers";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";

async function loadNineSliceShapeSvg(element: RenderableElement, project: ProjectRow): Promise<null | string> {
  const nineSlice = coerceFrameNineSliceSource(element.config.nineSlice);

  if (nineSlice.kind === "builtin") {
    return readBuiltinFrameShapeSvg(nineSlice.builtinId);
  }

  const ownerId = project.ownerId;
  const userImageId = nineSlice.userImageId.trim();

  if (!ownerId || !userImageId) {
    return null;
  }

  const loaded = await userImagesService.readFileBufferForOwner(ownerId, userImageId);

  if (loaded?.mimeType !== "image/svg+xml") {
    return null;
  }

  return loaded.buffer.toString("utf8");
}

export async function renderCanvasFrame(element: RenderableElement, project: ProjectRow): Promise<string> {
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
    const rawSvg = await loadNineSliceShapeSvg(element, project);

    if (!rawSvg) {
      return `
        <rect
          x="0"
          y="0"
          width="${pw}"
          height="${ph}"
          fill="#1e293b"
          opacity="0.35"
        />
      `.trim();
    }

    const nineSlice = coerceFrameNineSliceSource(element.config.nineSlice);
    const tinted = tintShapeSvg(rawSvg, color, opacityPercent);

    const markup = buildCanvasFrameNineSliceMarkup(tinted, {
      posterW: pw,
      posterH: ph,
      inset,
      frameThickness: strokeWidth,
      slice: resolveFrameNineSliceSlice(nineSlice),
      sourceSize: resolveFrameNineSliceSourceSize(nineSlice),
      tileMode: resolveFrameNineSliceTileMode(nineSlice),
    });

    return markup.replace(/<svg\b/, `<svg opacity="${opacity}"`);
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
