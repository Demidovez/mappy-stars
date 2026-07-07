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

/** Poster fill + background image use z-index 0 on the canvas stage. */
export const POSTER_CANVAS_BACKGROUND_Z_INDEX = 0;

/** Maps stack depth to a z-index strictly above {@link POSTER_CANVAS_BACKGROUND_Z_INDEX}. */
export function canvasLayerZIndex(depthIndex: number): number {
  return POSTER_CANVAS_BACKGROUND_Z_INDEX + 1 + Math.max(0, depthIndex);
}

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
  layoutScale: number,
  layerOrderDragPreview: boolean,
  layerOrderDragActiveId: null | string,
  committedVisibleStackIndexById: Map<string, number>,
): CSSProperties {
  const isActiveDragTarget =
    layerOrderDragPreview && layerOrderDragActiveId !== null && element.id === layerOrderDragActiveId;

  const depthIndex = isActiveDragTarget ? stackIndex : (committedVisibleStackIndexById.get(element.id) ?? 0);
  const stackDepth = Math.max(0, depthIndex);
  const zLiftPx = stackDepth * LAYER_ORDER_DRAG_Z_STEP_POSTER * layoutScale;

  const layerTransform = layerOrderDragPreview
    ? `translateZ(${zLiftPx}px) rotate(${element.rotation}deg)`
    : `rotate(${element.rotation}deg)`;

  return {
    left: `${element.x * layoutScale}px`,
    top: `${element.y * layoutScale}px`,
    width: `${element.width * layoutScale}px`,
    height: `${element.height * layoutScale}px`,
    zIndex: canvasLayerZIndex(depthIndex),
    transform: layerTransform,
    transformOrigin: "center",
    ...(layerOrderDragPreview ? { filter: LAYER_ORDER_DRAG_LAYER_DROP_SHADOW } : {}),
  };
}

export function resizeHandleLabelKey(elementType: EditorElement["type"]): string {
  if (elementType === "star-map") {
    return "Resize star map (free width and height; hold ⌘ or Ctrl to lock aspect ratio; hold Shift to lock drag axis)";
  }

  if (elementType === "image") {
    return "Resize image (free width and height; hold ⌘ or Ctrl to lock aspect ratio; hold Shift to lock drag axis)";
  }

  if (elementType === "text") {
    return "Resize text box (free width and height; hold ⌘ or Ctrl to lock aspect ratio; hold Shift to lock drag axis)";
  }

  if (elementType === "date") {
    return "Resize date box (free width and height; hold ⌘ or Ctrl to lock aspect ratio; hold Shift to lock drag axis)";
  }

  if (elementType === "coordinates") {
    return "Resize coordinates box (free width and height; hold ⌘ or Ctrl to lock aspect ratio; hold Shift to lock drag axis)";
  }

  return "Resize divider (free width and height; hold ⌘ or Ctrl to lock aspect ratio; hold Shift to lock drag axis)";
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
