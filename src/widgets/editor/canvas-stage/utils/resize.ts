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

/** Hold Shift to constrain resize to the drag axis picked since the last Shift release. */
export function pointerEventResizeConstrainsToOneAxis(event: ReactPointerEvent<Element>): boolean {
  if (event.shiftKey) {
    return true;
  }

  const native = event.nativeEvent;

  if (native instanceof PointerEvent && typeof native.getModifierState === "function") {
    return native.getModifierState("Shift");
  }

  return false;
}

/** Keep resize delta on the axis with the larger absolute movement (element-local space). */
export function constrainResizeDeltaToOneAxis(dw: number, dh: number): { dh: number; dw: number } {
  if (Math.abs(dw) >= Math.abs(dh)) {
    return { dw, dh: 0 };
  }

  return { dw: 0, dh };
}

const RESIZE_ONE_AXIS_LOCK_THRESHOLD_PX = 3;

export type ResizeOneAxisLock = "height" | "width";

/** Pick width/height once from poster-space pointer travel. */
export function resolveResizeOneAxisLock(
  lockedAxis: ResizeOneAxisLock | undefined,
  dpx: number,
  dpy: number,
  threshold = RESIZE_ONE_AXIS_LOCK_THRESHOLD_PX,
): ResizeOneAxisLock | undefined {
  if (lockedAxis) {
    return lockedAxis;
  }

  const absX = Math.abs(dpx);
  const absY = Math.abs(dpy);

  if (absX < threshold && absY < threshold) {
    return undefined;
  }

  return absX >= absY ? "width" : "height";
}

/** Shift release resets axis intent; Shift press opens a new constrained segment. */
export function updateResizeShiftGestureState(
  gesture: StarMapResizeGesture,
  pointerPoster: { x: number; y: number },
  elementSize: { height: number; width: number },
  options: { lockAspect: boolean; shiftHeld: boolean },
): void {
  gesture.oneAxisIntentOriginPoster ??= { ...gesture.startPointerPoster };

  const wasShiftHeld = gesture.shiftHeldPreviously ?? false;

  if (wasShiftHeld && !options.shiftHeld) {
    gesture.oneAxisLock = undefined;
    gesture.oneAxisIntentOriginPoster = { x: pointerPoster.x, y: pointerPoster.y };
    gesture.shiftSegment = undefined;
  }

  if (!options.lockAspect && options.shiftHeld) {
    gesture.shiftSegment ??= {
      pointerPoster: { x: pointerPoster.x, y: pointerPoster.y },
      width: elementSize.width,
      height: elementSize.height,
    };

    if (!gesture.oneAxisLock) {
      const intentOrigin = gesture.oneAxisIntentOriginPoster;

      gesture.oneAxisLock = resolveResizeOneAxisLock(
        undefined,
        pointerPoster.x - intentOrigin.x,
        pointerPoster.y - intentOrigin.y,
      );
    }
  }

  gesture.shiftHeldPreviously = options.shiftHeld;
}

export function computeResizePointerDeltas(
  gesture: StarMapResizeGesture,
  pointerPoster: { x: number; y: number },
  rotationDeg: number,
): { dh: number; dw: number; segmentStart?: { height: number; width: number } } {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (gesture.shiftSegment && gesture.oneAxisLock) {
    let segDpx = pointerPoster.x - gesture.shiftSegment.pointerPoster.x;
    let segDpy = pointerPoster.y - gesture.shiftSegment.pointerPoster.y;

    ({ dpx: segDpx, dpy: segDpy } = applyResizeOneAxisLock(segDpx, segDpy, gesture.oneAxisLock));

    return {
      dw: segDpx * cos + segDpy * sin,
      dh: -segDpx * sin + segDpy * cos,
      segmentStart: {
        width: gesture.shiftSegment.width,
        height: gesture.shiftSegment.height,
      },
    };
  }

  const dpx = pointerPoster.x - gesture.startPointerPoster.x;
  const dpy = pointerPoster.y - gesture.startPointerPoster.y;

  return {
    dw: dpx * cos + dpy * sin,
    dh: -dpx * sin + dpy * cos,
  };
}

function resizeStartDimensions(g: StarMapResizeGesture, m: ResizeMetrics): { startHeight: number; startWidth: number } {
  if (m.segmentStart) {
    return { startWidth: m.segmentStart.width, startHeight: m.segmentStart.height };
  }

  return { startWidth: g.startWidth, startHeight: g.startHeight };
}

/** Zero poster-space movement on the locked axis before mapping into element-local dw/dh. */
export function applyResizeOneAxisLock(
  dpx: number,
  dpy: number,
  lockedAxis: ResizeOneAxisLock | undefined,
): { dpx: number; dpy: number } {
  if (lockedAxis === "width") {
    return { dpx, dpy: 0 };
  }

  if (lockedAxis === "height") {
    return { dpx: 0, dpy };
  }

  return { dpx: 0, dpy: 0 };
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
    const { startWidth, startHeight } = resizeStartDimensions(g, m);

    nextW = freeResizeDim(startWidth, m.dw, DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX, m.maxDim);
    nextH = freeResizeDim(startHeight, m.dh, DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX, m.maxDim);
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
    const { startWidth, startHeight } = resizeStartDimensions(g, m);

    nextW = freeResizeDim(startWidth, m.dw, m.minSide, m.maxDim);
    nextH = freeResizeDim(startHeight, m.dh, m.minSide, m.maxDim);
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
    const { startWidth, startHeight } = resizeStartDimensions(g, m);

    nextW = freeResizeDim(startWidth, m.dw, TEXT_CANVAS_RESIZE_MIN_SIDE_PX, m.maxDim);
    nextH = freeResizeDim(startHeight, m.dh, TEXT_CANVAS_RESIZE_MIN_SIDE_PX, m.maxDim);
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
    const { startWidth, startHeight } = resizeStartDimensions(g, m);

    nextW = freeResizeDim(startWidth, m.dw, m.minSide, m.maxDim);
    nextH = freeResizeDim(startHeight, m.dh, m.minSide, m.maxDim);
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
