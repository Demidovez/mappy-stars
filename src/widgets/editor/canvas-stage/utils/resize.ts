import { type PointerEvent as ReactPointerEvent } from "react";

import {
  type CoordinatesElement,
  type DateElement,
  type DividerElement,
  type EditorElement,
  type ImageElement,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import {
  DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX,
  DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX,
  patchDividerDimensionsForFreeResizeAnchorTopLeft,
  patchDividerDimensionsResizeFromCenter,
  patchImageDimensionsForFreeResizeAnchorTopLeft,
  patchImageDimensionsForProportionalResize,
  patchStarMapDimensionsForFreeResizeAnchorTopLeft,
  patchStarMapDimensionsForResize,
  patchTextDimensionsForFreeResizeAnchorTopLeft,
  patchTextDimensionsResizeFromCenter,
  TEXT_CANVAS_RESIZE_MIN_SIDE_PX,
} from "@/shared/api";
import { coerceDividerCustomShape, dividerCustomShapeAspectRatio } from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerType } from "@/shared/lib/divider-type";

import { type ResizeMetrics, type StarMapResizeGesture } from "./types";

type TextBoxElement = CoordinatesElement | DateElement | TextElement;

/** Hold ⌘/Ctrl (or OS key) to lock aspect ratio while dragging the corner resize handle. */
export function pointerEventResizeLocksAspectRatio(event: ReactPointerEvent<Element>): boolean {
  if (event.metaKey || event.ctrlKey) {
    return true;
  }

  const native = event.nativeEvent;

  if (native instanceof PointerEvent && typeof native.getModifierState === "function") {
    return native.getModifierState("Meta") || native.getModifierState("Control") || native.getModifierState("OS");
  }

  return false;
}

function freeResizeDim(start: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, start + delta));
}

function computeProportionalResizeDimensions(
  startWidth: number,
  startHeight: number,
  dw: number,
  dh: number,
  minSide: number,
  maxDim: number,
): { nextH: number; nextW: number } {
  const ratio = startHeight > 1e-6 ? startWidth / startHeight : 1;
  const delta = (dw + dh) / 2;

  let nextW = startWidth + delta;
  let nextH = nextW / ratio;

  if (nextH > maxDim) {
    nextH = maxDim;
    nextW = nextH * ratio;
  }

  if (nextW > maxDim) {
    nextW = maxDim;
    nextH = nextW / ratio;
  }

  if (nextH < minSide) {
    nextH = minSide;
    nextW = nextH * ratio;
  }

  if (nextW < minSide) {
    nextW = minSide;
    nextH = nextW / ratio;
  }

  return { nextW, nextH };
}

function computeDividerResizePatch(
  el: DividerElement,
  g: StarMapResizeGesture,
  m: ResizeMetrics,
): Partial<EditorElement> {
  const isCustomShape = coerceDividerType(el.config.type) === "custom-shape";

  let nextW: number;
  let nextH: number;

  if (isCustomShape) {
    const aspectRatio = dividerCustomShapeAspectRatio(coerceDividerCustomShape(el.config.customShape));

    ({ nextW, nextH } = computeProportionalResizeDimensions(
      g.startWidth,
      g.startWidth / aspectRatio,
      m.dw,
      m.dh,
      DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX,
      m.maxDim,
    ));

    return m.lockAspect
      ? patchDividerDimensionsResizeFromCenter(el, nextW, nextH)
      : patchDividerDimensionsForFreeResizeAnchorTopLeft(
          nextW,
          nextH,
          g.imageAnchorPosterX ?? el.x,
          g.imageAnchorPosterY ?? el.y,
        );
  }

  if (m.lockAspect) {
    ({ nextW, nextH } = computeProportionalResizeDimensions(
      g.startWidth,
      g.startHeight,
      m.dw,
      m.dh,
      DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX,
      m.maxDim,
    ));
  } else {
    nextW = freeResizeDim(g.startWidth, m.dw, DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX, m.maxDim);
    nextH = freeResizeDim(g.startHeight, m.dh, DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX, m.maxDim);
  }

  return m.lockAspect
    ? patchDividerDimensionsResizeFromCenter(el, nextW, nextH)
    : patchDividerDimensionsForFreeResizeAnchorTopLeft(
        nextW,
        nextH,
        g.imageAnchorPosterX ?? el.x,
        g.imageAnchorPosterY ?? el.y,
      );
}

function computeImageResizePatch(el: ImageElement, g: StarMapResizeGesture, m: ResizeMetrics): Partial<EditorElement> {
  let nextW: number;
  let nextH: number;

  if (m.lockAspect) {
    ({ nextW, nextH } = computeProportionalResizeDimensions(
      g.startWidth,
      g.startHeight,
      m.dw,
      m.dh,
      m.minSide,
      m.maxDim,
    ));
  } else {
    nextW = freeResizeDim(g.startWidth, m.dw, m.minSide, m.maxDim);
    nextH = freeResizeDim(g.startHeight, m.dh, m.minSide, m.maxDim);
  }

  return m.lockAspect
    ? patchImageDimensionsForProportionalResize(el, nextW, nextH)
    : patchImageDimensionsForFreeResizeAnchorTopLeft(
        nextW,
        nextH,
        g.imageAnchorPosterX ?? el.x,
        g.imageAnchorPosterY ?? el.y,
      );
}

function computeTextBoxResizePatch(
  el: TextBoxElement,
  g: StarMapResizeGesture,
  m: ResizeMetrics,
): Partial<EditorElement> {
  let nextW: number;
  let nextH: number;

  if (m.lockAspect) {
    ({ nextW, nextH } = computeProportionalResizeDimensions(
      g.startWidth,
      g.startHeight,
      m.dw,
      m.dh,
      TEXT_CANVAS_RESIZE_MIN_SIDE_PX,
      m.maxDim,
    ));
  } else {
    nextW = freeResizeDim(g.startWidth, m.dw, TEXT_CANVAS_RESIZE_MIN_SIDE_PX, m.maxDim);
    nextH = freeResizeDim(g.startHeight, m.dh, TEXT_CANVAS_RESIZE_MIN_SIDE_PX, m.maxDim);
  }

  return m.lockAspect
    ? patchTextDimensionsResizeFromCenter(el, nextW, nextH)
    : patchTextDimensionsForFreeResizeAnchorTopLeft(
        nextW,
        nextH,
        g.imageAnchorPosterX ?? el.x,
        g.imageAnchorPosterY ?? el.y,
      );
}

function computeStarMapResizePatch(
  el: StarMapElement,
  g: StarMapResizeGesture,
  m: ResizeMetrics,
): Partial<EditorElement> {
  let nextW: number;
  let nextH: number;

  if (g.resizeMode === "star-map-circle" && m.lockAspect) {
    nextW = nextH = freeResizeDim(g.startWidth, (m.dw + m.dh) / 2, m.minSide, m.maxDim);
  } else if (m.lockAspect && g.resizeMode !== "star-map-circle") {
    ({ nextW, nextH } = computeProportionalResizeDimensions(
      g.startWidth,
      g.startHeight,
      m.dw,
      m.dh,
      m.minSide,
      m.maxDim,
    ));
  } else {
    nextW = freeResizeDim(g.startWidth, m.dw, m.minSide, m.maxDim);
    nextH = freeResizeDim(g.startHeight, m.dh, m.minSide, m.maxDim);
  }

  return m.lockAspect
    ? patchStarMapDimensionsForResize(el, nextW, nextH)
    : patchStarMapDimensionsForFreeResizeAnchorTopLeft(
        el,
        nextW,
        nextH,
        g.imageAnchorPosterX ?? el.x,
        g.imageAnchorPosterY ?? el.y,
      );
}

/** Dispatches a resize gesture to the per-element patch builder, or null when the element type mismatches. */
export function computeResizePatch(
  el: EditorElement,
  g: StarMapResizeGesture,
  m: ResizeMetrics,
): null | Partial<EditorElement> {
  if (g.resizeMode === "divider") {
    return el.type === "divider" ? computeDividerResizePatch(el, g, m) : null;
  }

  if (g.resizeMode === "image") {
    return el.type === "image" ? computeImageResizePatch(el, g, m) : null;
  }

  if (g.resizeMode === "text" || g.resizeMode === "date" || g.resizeMode === "coordinates") {
    return el.type === g.resizeMode ? computeTextBoxResizePatch(el, g, m) : null;
  }

  return el.type === "star-map" ? computeStarMapResizePatch(el, g, m) : null;
}
