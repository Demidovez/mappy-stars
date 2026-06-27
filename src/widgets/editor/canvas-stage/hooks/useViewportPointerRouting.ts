import { type PointerEvent as ReactPointerEvent, type RefObject, useCallback } from "react";

import {
  type DragState,
  type MarqueePointerSession,
  type StarMapResizeGesture,
  type ViewportPanDrag,
  type ViewState,
} from "../utils/types";

interface UseViewportPointerRoutingArgs {
  dragStateRef: RefObject<DragState | null>;
  elementDragPointerIdRef: RefObject<null | number>;
  marqueeAdditiveBaseRef: RefObject<readonly string[]>;
  marqueeSessionRef: RefObject<MarqueePointerSession | null>;
  panDragRef: RefObject<null | ViewportPanDrag>;
  selectedElementIds: readonly string[];
  spaceHeld: boolean;
  starMapResizeRef: RefObject<null | StarMapResizeGesture>;
  suppressViewportLostCaptureRef: RefObject<boolean>;
  viewRef: RefObject<ViewState>;
  /** On mobile, one-finger drag on empty viewport pans instead of marquee. */
  preferPanOverMarquee?: boolean;
  abortMarqueeSession: () => void;
  endElementDrag: (scheduleAutosave?: boolean) => void;
  endStarMapResize: (scheduleAutosave: boolean) => void;
  endViewportPan: (event: ReactPointerEvent<HTMLDivElement>) => void;
  finishMarqueeOnPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => boolean;
  handlePointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  handleStarMapResizePointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  setPanX: (value: number) => void;
  setPanY: (value: number) => void;
  setViewportPanPointerId: (value: null | number) => void;
  updateMarqueeBoxFromClient: (session: MarqueePointerSession, clientX: number, clientY: number) => void;
}

/** Routes pointer events on the outer viewport to the active gesture (resize, drag, marquee, or pan). */
export function useViewportPointerRouting(args: UseViewportPointerRoutingArgs) {
  const {
    abortMarqueeSession,
    dragStateRef,
    elementDragPointerIdRef,
    endElementDrag,
    endStarMapResize,
    endViewportPan,
    finishMarqueeOnPointerUp,
    handlePointerMove,
    handleStarMapResizePointerMove,
    marqueeAdditiveBaseRef,
    marqueeSessionRef,
    panDragRef,
    selectedElementIds,
    setPanX,
    setPanY,
    setViewportPanPointerId,
    spaceHeld,
    starMapResizeRef,
    suppressViewportLostCaptureRef,
    updateMarqueeBoxFromClient,
    viewRef,
    preferPanOverMarquee = false,
  } = args;

  const handleViewportPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        handleStarMapResizePointerMove(event);

        return;
      }

      if (dragStateRef.current !== null && elementDragPointerIdRef.current === event.pointerId) {
        handlePointerMove(event);

        return;
      }

      const ms = marqueeSessionRef.current;

      if (ms?.root === "viewport" && ms.pointerId === event.pointerId) {
        updateMarqueeBoxFromClient(ms, event.clientX, event.clientY);

        return;
      }

      const drag = panDragRef.current;

      if (drag?.pointerId !== event.pointerId) {
        return;
      }

      const nextPanX = drag.startPanX + event.clientX - drag.startClientX;
      const nextPanY = drag.startPanY + event.clientY - drag.startClientY;

      viewRef.current = { zoom: viewRef.current.zoom, panX: nextPanX, panY: nextPanY };
      setPanX(nextPanX);
      setPanY(nextPanY);
    },
    [
      handleStarMapResizePointerMove,
      handlePointerMove,
      updateMarqueeBoxFromClient,
      starMapResizeRef,
      elementDragPointerIdRef,
      dragStateRef,
      marqueeSessionRef,
      panDragRef,
      setPanX,
      setPanY,
      viewRef,
    ],
  );

  const handleViewportPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(true);

        return;
      }

      if (dragStateRef.current !== null && elementDragPointerIdRef.current === event.pointerId) {
        // Grey padding around the poster is part of the editor; same autosave as releasing on the poster.
        endElementDrag(true);

        return;
      }

      if (finishMarqueeOnPointerUp(event)) {
        return;
      }

      endViewportPan(event);
    },
    [
      endStarMapResize,
      endElementDrag,
      finishMarqueeOnPointerUp,
      endViewportPan,
      starMapResizeRef,
      elementDragPointerIdRef,
      dragStateRef,
    ],
  );

  const handleViewportLostPointerCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (suppressViewportLostCaptureRef.current) {
        return;
      }

      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(false);

        return;
      }

      if (elementDragPointerIdRef.current === event.pointerId && dragStateRef.current !== null) {
        endElementDrag(false);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session?.root === "viewport" && session.pointerId === event.pointerId) {
        abortMarqueeSession();

        return;
      }

      endViewportPan(event);
    },
    [
      endStarMapResize,
      endElementDrag,
      abortMarqueeSession,
      endViewportPan,
      suppressViewportLostCaptureRef,
      starMapResizeRef,
      elementDragPointerIdRef,
      dragStateRef,
      marqueeSessionRef,
    ],
  );

  const handleViewportPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(false);

        return;
      }

      if (dragStateRef.current !== null && elementDragPointerIdRef.current === event.pointerId) {
        endElementDrag(false);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session?.root === "viewport" && session.pointerId === event.pointerId) {
        abortMarqueeSession();

        return;
      }

      endViewportPan(event);
    },
    [
      endStarMapResize,
      endElementDrag,
      abortMarqueeSession,
      endViewportPan,
      starMapResizeRef,
      elementDragPointerIdRef,
      dragStateRef,
      marqueeSessionRef,
    ],
  );

  const handleViewportPointerDownCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const spacePan = spaceHeld && event.button === 0;
      const middlePan = event.button === 1;

      if (spacePan || middlePan) {
        event.preventDefault();
        event.stopPropagation();

        const v = viewRef.current;

        panDragRef.current = {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          startPanX: v.panX,
          startPanY: v.panY,
        };
        setViewportPanPointerId(event.pointerId);
        event.currentTarget.setPointerCapture(event.pointerId);

        return;
      }

      if (event.target === event.currentTarget && event.button === 0 && !spaceHeld) {
        if (preferPanOverMarquee) {
          event.preventDefault();
          event.stopPropagation();

          const v = viewRef.current;

          panDragRef.current = {
            pointerId: event.pointerId,
            startClientX: event.clientX,
            startClientY: event.clientY,
            startPanX: v.panX,
            startPanY: v.panY,
          };
          setViewportPanPointerId(event.pointerId);
          event.currentTarget.setPointerCapture(event.pointerId);

          return;
        }

        marqueeAdditiveBaseRef.current = selectedElementIds;
        marqueeSessionRef.current = {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          additive: event.metaKey || event.ctrlKey,
          active: false,
          root: "viewport",
        };

        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* */
        }
      }
    },
    [
      spaceHeld,
      preferPanOverMarquee,
      selectedElementIds,
      viewRef,
      panDragRef,
      setViewportPanPointerId,
      marqueeAdditiveBaseRef,
      marqueeSessionRef,
    ],
  );

  return {
    handleViewportLostPointerCapture,
    handleViewportPointerCancel,
    handleViewportPointerDownCapture,
    handleViewportPointerMove,
    handleViewportPointerUp,
  };
}
