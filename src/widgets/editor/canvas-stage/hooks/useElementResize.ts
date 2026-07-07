import { type PointerEvent as ReactPointerEvent, type RefObject, useCallback, useRef } from "react";

import {
  type CoordinatesElement,
  type DateElement,
  type DividerElement,
  type EditorElement,
  type EditorProject,
  type ImageElement,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { trackUmamiEvent } from "@/shared/lib/umami";

import {
  computeResizePatch,
  computeResizePointerDeltas,
  pointerEventResizeConstrainsToOneAxis,
  pointerEventResizeLocksAspectRatio,
  updateResizeShiftGestureState,
} from "../utils/resize";
import { type StarMapResizeGesture, type ViewState } from "../utils/types";
import { clientToPoster } from "../utils/view-math";

interface UseElementResizeArgs {
  elementDragPointerIdRef: RefObject<null | number>;
  project: EditorProject;
  spaceHeld: boolean;
  suppressViewportLostCaptureRef: RefObject<boolean>;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  onStarMapResize: (elementId: string, patch: Partial<EditorElement>) => void;
  onCanvasElementDragEnd?: (scheduleAutosave: boolean) => void;
  onCanvasElementDragStart?: () => void;
  onMoveGestureStart?: () => void;
  onStarMapResizeGestureEnd?: () => void;
}

/** Corner-handle resize gesture for star-map, image, divider, and text layers. */
export function useElementResize({
  project,
  spaceHeld,
  viewportRef,
  viewRef,
  elementDragPointerIdRef,
  suppressViewportLostCaptureRef,
  onStarMapResize,
  onStarMapResizeGestureEnd,
  onMoveGestureStart,
  onCanvasElementDragStart,
  onCanvasElementDragEnd,
}: UseElementResizeArgs) {
  const starMapResizeRef = useRef<null | StarMapResizeGesture>(null);

  const endStarMapResize = useCallback(
    (scheduleAutosave: boolean) => {
      const had = starMapResizeRef.current !== null;

      starMapResizeRef.current = null;

      const capturePid = elementDragPointerIdRef.current;

      if (capturePid !== null && viewportRef.current) {
        suppressViewportLostCaptureRef.current = true;

        try {
          viewportRef.current.releasePointerCapture(capturePid);
        } catch {
          /* */
        } finally {
          suppressViewportLostCaptureRef.current = false;
        }
      }

      elementDragPointerIdRef.current = null;

      if (had) {
        trackUmamiEvent("canvas_element_resize");
        onStarMapResizeGestureEnd?.();
        onCanvasElementDragEnd?.(scheduleAutosave);
      }
    },
    [
      onCanvasElementDragEnd,
      onStarMapResizeGestureEnd,
      elementDragPointerIdRef,
      suppressViewportLostCaptureRef,
      viewportRef,
    ],
  );

  const handleStarMapResizePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const g = starMapResizeRef.current;

      if (!g || !viewportRef.current) {
        return;
      }

      const el = project.config.elements.find((e) => e.id === g.elementId);

      if (!el) {
        return;
      }

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      const p = clientToPoster(
        event.clientX,
        event.clientY,
        rect,
        z,
        px,
        py,
        project.config.width,
        project.config.height,
      );

      const lockAspect = pointerEventResizeLocksAspectRatio(event);
      const shiftHeld = pointerEventResizeConstrainsToOneAxis(event);

      updateResizeShiftGestureState(g, p, { width: el.width, height: el.height }, { lockAspect, shiftHeld });

      const { dw, dh, segmentStart } = computeResizePointerDeltas(g, p, g.rotationDeg);

      const patch = computeResizePatch(el, g, {
        dw,
        dh,
        lockAspect,
        segmentStart,
        maxDim: Math.max(project.config.width, project.config.height) * 8,
        minSide: 32,
      });

      if (patch) {
        onStarMapResize(el.id, patch);
      }
    },
    [onStarMapResize, project.config.elements, project.config.height, project.config.width, viewRef, viewportRef],
  );

  const beginResizeGesture = useCallback(
    (gesture: StarMapResizeGesture, event: ReactPointerEvent<HTMLButtonElement>) => {
      starMapResizeRef.current = {
        ...gesture,
        oneAxisIntentOriginPoster: { ...gesture.startPointerPoster },
        shiftHeldPreviously: pointerEventResizeConstrainsToOneAxis(event),
      };

      onMoveGestureStart?.();
      onCanvasElementDragStart?.();
      elementDragPointerIdRef.current = event.pointerId;

      try {
        viewportRef.current?.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [onMoveGestureStart, onCanvasElementDragStart, elementDragPointerIdRef, viewportRef],
  );

  const handleStarMapResizeHandlePointerDown = useCallback(
    (element: StarMapElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const normalized = normalizeStarMapConfig(element.config);
      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      const p = clientToPoster(
        event.clientX,
        event.clientY,
        rect,
        z,
        px,
        py,
        project.config.width,
        project.config.height,
      );

      beginResizeGesture(
        {
          elementId: element.id,
          startPointerPoster: { x: p.x, y: p.y },
          startWidth: element.width,
          startHeight: element.height,
          rotationDeg: element.rotation,
          resizeMode: normalized.shape === "circle" ? "star-map-circle" : "star-map-rect",
          imageAnchorPosterX: element.x,
          imageAnchorPosterY: element.y,
        },
        event,
      );
    },
    [spaceHeld, project.config.width, project.config.height, viewRef, viewportRef, beginResizeGesture],
  );

  const handleImageResizeHandlePointerDown = useCallback(
    (element: ImageElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      const p = clientToPoster(
        event.clientX,
        event.clientY,
        rect,
        z,
        px,
        py,
        project.config.width,
        project.config.height,
      );

      beginResizeGesture(
        {
          elementId: element.id,
          startPointerPoster: { x: p.x, y: p.y },
          startWidth: element.width,
          startHeight: element.height,
          rotationDeg: element.rotation,
          resizeMode: "image",
          imageAnchorPosterX: element.x,
          imageAnchorPosterY: element.y,
        },
        event,
      );
    },
    [spaceHeld, project.config.width, project.config.height, viewRef, viewportRef, beginResizeGesture],
  );

  const handleDividerResizeHandlePointerDown = useCallback(
    (element: DividerElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      const p = clientToPoster(
        event.clientX,
        event.clientY,
        rect,
        z,
        px,
        py,
        project.config.width,
        project.config.height,
      );

      beginResizeGesture(
        {
          elementId: element.id,
          startPointerPoster: { x: p.x, y: p.y },
          startWidth: element.width,
          startHeight: element.height,
          rotationDeg: element.rotation,
          resizeMode: "divider",
          imageAnchorPosterX: element.x,
          imageAnchorPosterY: element.y,
        },
        event,
      );
    },
    [spaceHeld, project.config.width, project.config.height, viewRef, viewportRef, beginResizeGesture],
  );

  const handleTextResizeHandlePointerDown = useCallback(
    (element: CoordinatesElement | DateElement | TextElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      const p = clientToPoster(
        event.clientX,
        event.clientY,
        rect,
        z,
        px,
        py,
        project.config.width,
        project.config.height,
      );

      beginResizeGesture(
        {
          elementId: element.id,
          startPointerPoster: { x: p.x, y: p.y },
          startWidth: element.width,
          startHeight: element.height,
          rotationDeg: element.rotation,
          resizeMode: element.type,
          imageAnchorPosterX: element.x,
          imageAnchorPosterY: element.y,
        },
        event,
      );
    },
    [spaceHeld, project.config.width, project.config.height, viewRef, viewportRef, beginResizeGesture],
  );

  return {
    endStarMapResize,
    handleDividerResizeHandlePointerDown,
    handleImageResizeHandlePointerDown,
    handleStarMapResizeHandlePointerDown,
    handleTextResizeHandlePointerDown,
    handleStarMapResizePointerMove,
    starMapResizeRef,
  };
}
