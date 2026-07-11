import { coerceCanvasFrameType } from "@/shared/lib/canvas-frame-type";
import { coerceDividerType } from "@/shared/lib/divider-type";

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
