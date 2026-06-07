import { type CSSProperties } from "react";

import { type EditorElement } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { starMapRingSelectionPadPoster } from "@/shared/lib/star-map-ring-geometry";

import {
  CANVAS_FRAME,
  DIVIDER_SELECTION_CHROME_PAD_PX,
  LAYER_ORDER_DRAG_LAYER_DROP_SHADOW,
  LAYER_ORDER_DRAG_Z_STEP_POSTER,
} from "./constants";

export function selectionChromePadForElement(element: EditorElement): {
  padX: number;
  padY: number;
} {
  if (element.type === "divider") {
    return {
      padX: DIVIDER_SELECTION_CHROME_PAD_PX,
      padY: DIVIDER_SELECTION_CHROME_PAD_PX,
    };
  }

  if (element.type !== "star-map") {
    return { padX: 0, padY: 0 };
  }

  return starMapRingSelectionPadPoster(
    element.width,
    element.height,
    normalizeStarMapConfig(element.config).mapRingFrames,
  );
}

export function layerOuterFramePlacementStyle(
  element: EditorElement,
  stackIndex: number,
  zoom: number,
  layerOrderDragPreview: boolean,
  layerOrderDragActiveId: null | string,
  committedVisibleStackIndexById: Map<string, number>,
): CSSProperties {
  const isActiveDragTarget =
    layerOrderDragPreview && layerOrderDragActiveId !== null && element.id === layerOrderDragActiveId;

  const depthIndex = isActiveDragTarget ? stackIndex : (committedVisibleStackIndexById.get(element.id) ?? 0);
  const zLiftPx = depthIndex * LAYER_ORDER_DRAG_Z_STEP_POSTER * zoom;

  const layerTransform = layerOrderDragPreview
    ? `translateZ(${zLiftPx}px) rotate(${element.rotation}deg)`
    : `rotate(${element.rotation}deg)`;

  return {
    left: `${element.x * zoom}px`,
    top: `${element.y * zoom}px`,
    width: `${element.width * zoom}px`,
    height: `${element.height * zoom}px`,
    transform: layerTransform,
    transformOrigin: "center",
    ...(layerOrderDragPreview ? { filter: LAYER_ORDER_DRAG_LAYER_DROP_SHADOW } : {}),
  };
}

export function resizeHandleLabelKey(elementType: EditorElement["type"]): string {
  if (elementType === "star-map") {
    return "editorStarMapResizeHandleAria";
  }

  if (elementType === "image") {
    return "editorImageResizeHandleAria";
  }

  return "editorDividerResizeHandleAria";
}

export function layerElementCursorClass(dragActive: boolean, element: EditorElement, spaceHeld: boolean): string {
  if (dragActive) {
    return "cursor-grabbing";
  }

  if (element.locked || element.type === CANVAS_FRAME) {
    return "cursor-default";
  }

  if (spaceHeld) {
    return "cursor-grab";
  }

  return "cursor-move";
}
