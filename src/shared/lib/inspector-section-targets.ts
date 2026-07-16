import { coerceCanvasFrameType } from "@/shared/lib/canvas-frame-type";
import { coerceDividerType } from "@/shared/lib/divider-type";
import { coerceStarMapShape } from "@/shared/lib/star-map-config";
import { resolveRenderableStarMapCustomFrame } from "@/shared/lib/star-map-frame/catalog";
import { coerceStarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";

import type { EditorElement } from "@/entities/project";

export function findCanvasFrameNineSliceElementId(elements: readonly EditorElement[]): null | string {
  for (const element of elements) {
    if (element.type !== "canvas-frame") {
      continue;
    }

    if (coerceCanvasFrameType(element.config.type) === "nine-slice") {
      return element.id;
    }
  }

  return null;
}

export function findCustomShapeDividerElementId(elements: readonly EditorElement[]): null | string {
  for (const element of elements) {
    if (element.type !== "divider") {
      continue;
    }

    if (coerceDividerType(element.config.type) === "custom-shape") {
      return element.id;
    }
  }

  return null;
}

/** First star map whose custom frame actually renders — same gate as `projectUsesStarMapCustomFrame`. */
export function findStarMapCustomFrameElementId(elements: readonly EditorElement[]): null | string {
  for (const element of elements) {
    if (element.type !== "star-map") {
      continue;
    }

    const frame = coerceStarMapFrameConfig(element.config.frame);

    if (resolveRenderableStarMapCustomFrame(frame, coerceStarMapShape(element.config.shape)) !== null) {
      return element.id;
    }
  }

  return null;
}
