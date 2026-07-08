import { type RefObject, useEffect, useRef } from "react";

import { type EditorProject } from "@/entities/project";

import { computePinchZoomRatio, pointerDistance, pointerMidpoint } from "../utils/touch-gesture-math";
import { trackCanvasZoomPinch } from "../utils/track-canvas-zoom";
import { type ViewState } from "../utils/types";
import { clampZoomToFitHudRange, resolveZoomHudMaxPercentOfFit } from "../utils/view-math";
import { zoomAroundViewportPivot } from "../utils/view-pivot-math";

interface UseCanvasTouchGesturesArgs {
  elementDragPointerIdRef: RefObject<null | number>;
  enabled: boolean;
  isAuthenticated: boolean;
  project: EditorProject;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  setPanX: (value: number) => void;
  setPanY: (value: number) => void;
  setZoom: (value: number) => void;
}

type PointerPoint = { x: number; y: number };

type PinchSession = {
  pivotX: number;
  pivotY: number;
  startDistance: number;
  startPanX: number;
  startPanY: number;
  startZoom: number;
};

/** Pinch-to-zoom and two-finger pan on the canvas viewport (mobile). */
export function useCanvasTouchGestures({
  enabled,
  isAuthenticated,
  viewportRef,
  viewRef,
  elementDragPointerIdRef,
  setZoom,
  setPanX,
  setPanY,
  project,
}: UseCanvasTouchGesturesArgs) {
  const pointersRef = useRef(new Map<number, PointerPoint>());
  const pinchRef = useRef<null | PinchSession>(null);
  const zoomHudMaxPercentOfFit = resolveZoomHudMaxPercentOfFit(isAuthenticated);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const toLocal = (clientX: number, clientY: number, rect: DOMRect): PointerPoint => ({
      x: clientX - rect.left,
      y: clientY - rect.top,
    });

    const syncPinchSession = (rect: DOMRect) => {
      const entries = [...pointersRef.current.entries()];

      if (entries.length !== 2) {
        pinchRef.current = null;

        return;
      }

      const first = entries[0];
      const second = entries[1];

      if (first === undefined || second === undefined) {
        return;
      }

      const a = toLocal(first[1].x, first[1].y, rect);
      const b = toLocal(second[1].x, second[1].y, rect);
      const mid = pointerMidpoint(a, b);
      const v = viewRef.current;

      pinchRef.current = {
        startDistance: pointerDistance(a, b),
        startZoom: v.zoom,
        startPanX: v.panX,
        startPanY: v.panY,
        pivotX: mid.x,
        pivotY: mid.y,
      };
    };

    const applyTwoPointerGesture = (rect: DOMRect) => {
      const session = pinchRef.current;
      const entries = [...pointersRef.current.entries()];

      if (session === null || entries.length !== 2) {
        return;
      }

      const first = entries[0];
      const second = entries[1];

      if (first === undefined || second === undefined) {
        return;
      }

      const a = toLocal(first[1].x, first[1].y, rect);
      const b = toLocal(second[1].x, second[1].y, rect);
      const mid = pointerMidpoint(a, b);
      const ratio = computePinchZoomRatio(session.startDistance, pointerDistance(a, b));
      const rawZoom = session.startZoom * ratio;

      const nextZoom = clampZoomToFitHudRange(
        rawZoom,
        rect.width,
        rect.height,
        project.config.width,
        project.config.height,
        zoomHudMaxPercentOfFit,
      );

      const zoomed = zoomAroundViewportPivot({
        panX: session.startPanX + (mid.x - session.pivotX),
        panY: session.startPanY + (mid.y - session.pivotY),
        pivotX: mid.x,
        pivotY: mid.y,
        zoom: session.startZoom,
        nextZoom,
        posterWidth: project.config.width,
        posterHeight: project.config.height,
      });

      viewRef.current = zoomed;
      setZoom(zoomed.zoom);
      setPanX(zoomed.panX);
      setPanY(zoomed.panY);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (elementDragPointerIdRef.current !== null) {
        return;
      }

      if (event.pointerType !== "touch" && event.pointerType !== "pen") {
        return;
      }

      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointersRef.current.size === 2) {
        event.preventDefault();
        syncPinchSession(el.getBoundingClientRect());
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointersRef.current.has(event.pointerId)) {
        return;
      }

      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointersRef.current.size === 2) {
        event.preventDefault();
        applyTwoPointerGesture(el.getBoundingClientRect());
      }
    };

    const clearPointer = (pointerId: number) => {
      const hadPinch = pinchRef.current !== null && pointersRef.current.size === 2;

      pointersRef.current.delete(pointerId);

      if (hadPinch && pointersRef.current.size < 2) {
        trackCanvasZoomPinch();
      }

      if (pointersRef.current.size < 2) {
        pinchRef.current = null;
      }

      if (pointersRef.current.size === 2) {
        syncPinchSession(el.getBoundingClientRect());
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      clearPointer(event.pointerId);
    };

    const onPointerCancel = (event: PointerEvent) => {
      clearPointer(event.pointerId);
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);

    const pointers = pointersRef.current;
    const pinchState = pinchRef;

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerCancel);
      pointers.clear();
      pinchState.current = null;
    };
  }, [
    enabled,
    isAuthenticated,
    elementDragPointerIdRef,
    project.config.height,
    project.config.width,
    setPanX,
    setPanY,
    setZoom,
    viewRef,
    viewportRef,
    zoomHudMaxPercentOfFit,
  ]);
}
