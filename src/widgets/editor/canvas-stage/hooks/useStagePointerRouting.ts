import { type PointerEvent as ReactPointerEvent, type RefObject, useCallback } from "react";

import { type DragState, type MarqueePointerSession, type StarMapResizeGesture } from "../utils/types";

interface UseStagePointerRoutingArgs {
  dragStateRef: RefObject<DragState | null>;
  elementDragPointerIdRef: RefObject<null | number>;
  marqueeAdditiveBaseRef: RefObject<readonly string[]>;
  marqueeSessionRef: RefObject<MarqueePointerSession | null>;
  selectedElementIds: readonly string[];
  spaceHeld: boolean;
  starMapResizeRef: RefObject<null | StarMapResizeGesture>;
  suppressNextStageClickClearRef: RefObject<boolean>;
  abortMarqueeSession: () => void;
  endElementDrag: (scheduleAutosave?: boolean) => void;
  endStarMapResize: (scheduleAutosave: boolean) => void;
  finishMarqueeOnPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => boolean;
  handlePointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  handleStarMapResizePointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onSelect: (elementId: null | string, additive?: boolean) => void;
  updateMarqueeBoxFromClient: (session: MarqueePointerSession, clientX: number, clientY: number) => void;
}

/** Routes pointer events on the inner stage (poster) to the active gesture, plus background click/deselect. */
export function useStagePointerRouting(args: UseStagePointerRoutingArgs) {
  const {
    abortMarqueeSession,
    dragStateRef,
    elementDragPointerIdRef,
    endElementDrag,
    endStarMapResize,
    finishMarqueeOnPointerUp,
    handlePointerMove,
    handleStarMapResizePointerMove,
    marqueeAdditiveBaseRef,
    marqueeSessionRef,
    onSelect,
    selectedElementIds,
    spaceHeld,
    starMapResizeRef,
    suppressNextStageClickClearRef,
    updateMarqueeBoxFromClient,
  } = args;

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || spaceHeld || event.target !== event.currentTarget) {
        return;
      }

      marqueeAdditiveBaseRef.current = selectedElementIds;
      marqueeSessionRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        additive: event.metaKey || event.ctrlKey,
        active: false,
        root: "stage",
      };

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [spaceHeld, selectedElementIds, marqueeAdditiveBaseRef, marqueeSessionRef],
  );

  const handleStagePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        handleStarMapResizePointerMove(event);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session?.pointerId === event.pointerId && session.root === "stage") {
        updateMarqueeBoxFromClient(session, event.clientX, event.clientY);

        return;
      }

      handlePointerMove(event);
    },
    [
      handleStarMapResizePointerMove,
      updateMarqueeBoxFromClient,
      handlePointerMove,
      starMapResizeRef,
      elementDragPointerIdRef,
      marqueeSessionRef,
    ],
  );

  const handleStagePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(true);

        return;
      }

      if (dragStateRef.current !== null && elementDragPointerIdRef.current === event.pointerId) {
        endElementDrag(true);

        return;
      }

      if (finishMarqueeOnPointerUp(event)) {
        return;
      }

      endElementDrag(true);
    },
    [
      endStarMapResize,
      endElementDrag,
      finishMarqueeOnPointerUp,
      starMapResizeRef,
      elementDragPointerIdRef,
      dragStateRef,
    ],
  );

  const handleStagePointerCancel = useCallback(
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

      if (session?.root === "stage" && session.pointerId === event.pointerId) {
        abortMarqueeSession();

        return;
      }

      endElementDrag(true);
    },
    [
      endStarMapResize,
      endElementDrag,
      abortMarqueeSession,
      starMapResizeRef,
      elementDragPointerIdRef,
      dragStateRef,
      marqueeSessionRef,
    ],
  );

  const handleStagePointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (marqueeSessionRef.current?.pointerId === event.pointerId && marqueeSessionRef.current.root === "stage") {
        return;
      }

      if (elementDragPointerIdRef.current !== null && elementDragPointerIdRef.current === event.pointerId) {
        return;
      }

      endElementDrag(false);
    },
    [endElementDrag, marqueeSessionRef, elementDragPointerIdRef],
  );

  const handleStageLostPointerCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = marqueeSessionRef.current;

      if (session?.pointerId !== event.pointerId || session.root !== "stage") {
        return;
      }

      abortMarqueeSession();
    },
    [abortMarqueeSession, marqueeSessionRef],
  );

  const handleStageClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) {
        return;
      }

      if (suppressNextStageClickClearRef.current) {
        suppressNextStageClickClearRef.current = false;

        return;
      }

      if (event.metaKey || event.ctrlKey) {
        return;
      }

      onSelect(null);
    },
    [onSelect, suppressNextStageClickClearRef],
  );

  const handleStageKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter") {
        onSelect(null);
      }
    },
    [onSelect],
  );

  return {
    handleStageClick,
    handleStageKeyDown,
    handleStageLostPointerCapture,
    handleStagePointerCancel,
    handleStagePointerDown,
    handleStagePointerLeave,
    handleStagePointerMove,
    handleStagePointerUp,
  };
}
