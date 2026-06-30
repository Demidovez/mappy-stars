import { type PointerEvent as ReactPointerEvent, type RefObject, useCallback, useRef, useState } from "react";

import { type EditorElement } from "@/entities/project";

import { MARQUEE_THRESHOLD_PX } from "../utils/constants";
import { collectElementsInMarquee } from "../utils/element-geometry";
import { type DragState, type MarqueePointerSession, type ViewState } from "../utils/types";
import { clientToPoster } from "../utils/view-math";

interface UseMarqueeSelectionArgs {
  dragStateRef: RefObject<DragState | null>;
  elementDragPointerIdRef: RefObject<null | number>;
  marqueeAdditiveBaseRef: RefObject<readonly string[]>;
  posterHeight: number;
  posterWidth: number;
  sortedElements: readonly EditorElement[];
  stageRef: RefObject<HTMLDivElement | null>;
  suppressNextStageClickClearRef: RefObject<boolean>;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  onMarqueeSelect: (
    elementIds: readonly string[],
    additive: boolean,
    additiveMergeBase?: null | readonly string[],
  ) => void;
  onSelect: (elementId: null | string, additive?: boolean) => void;
}

/** Drag-rectangle (marquee) selection started on the empty stage or viewport. */
export function useMarqueeSelection({
  sortedElements,
  posterWidth,
  posterHeight,
  viewportRef,
  stageRef,
  viewRef,
  dragStateRef,
  elementDragPointerIdRef,
  marqueeAdditiveBaseRef,
  suppressNextStageClickClearRef,
  onMarqueeSelect,
  onSelect,
}: UseMarqueeSelectionArgs) {
  const [marqueeBox, setMarqueeBox] = useState<null | { h: number; w: number; x: number; y: number }>(null);
  const marqueeSessionRef = useRef<MarqueePointerSession | null>(null);

  const applyMarqueeSelectionFromClient = useCallback(
    (session: MarqueePointerSession, endClientX: number, endClientY: number) => {
      if (!session.active) {
        return;
      }

      const vp = viewportRef.current;

      if (!vp) {
        return;
      }

      const rect = vp.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p0 = clientToPoster(session.startClientX, session.startClientY, rect, z, px, py, posterWidth, posterHeight);
      const p1 = clientToPoster(endClientX, endClientY, rect, z, px, py, posterWidth, posterHeight);

      const marqueePoster = {
        minX: Math.min(p0.x, p1.x),
        minY: Math.min(p0.y, p1.y),
        maxX: Math.max(p0.x, p1.x),
        maxY: Math.max(p0.y, p1.y),
      };

      const layerOrder = new Map(sortedElements.map((el, i) => [el.id, i] as const));

      const ids = collectElementsInMarquee(sortedElements, marqueePoster).sort(
        (a, b) => (layerOrder.get(a) ?? 0) - (layerOrder.get(b) ?? 0),
      );

      onMarqueeSelect(ids, session.additive, session.additive ? marqueeAdditiveBaseRef.current : undefined);
    },
    [sortedElements, onMarqueeSelect, marqueeAdditiveBaseRef, viewRef, viewportRef, posterWidth, posterHeight],
  );

  const abortMarqueeSession = useCallback(() => {
    marqueeSessionRef.current = null;
    setMarqueeBox(null);
  }, []);

  const updateMarqueeBoxFromClient = useCallback(
    (session: MarqueePointerSession, clientX: number, clientY: number) => {
      const vp = viewportRef.current;

      if (!vp) {
        return;
      }

      const vr = vp.getBoundingClientRect();

      if (!session.active) {
        const dx = clientX - session.startClientX;
        const dy = clientY - session.startClientY;

        if (Math.hypot(dx, dy) >= MARQUEE_THRESHOLD_PX) {
          session.active = true;
        }
      }

      if (session.active) {
        setMarqueeBox({
          x: Math.min(session.startClientX, clientX) - vr.left,
          y: Math.min(session.startClientY, clientY) - vr.top,
          w: Math.abs(clientX - session.startClientX),
          h: Math.abs(clientY - session.startClientY),
        });
        applyMarqueeSelectionFromClient(session, clientX, clientY);
      }
    },
    [applyMarqueeSelectionFromClient, viewportRef],
  );

  const finishMarqueeOnPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): boolean => {
      if (dragStateRef.current !== null && elementDragPointerIdRef.current === event.pointerId) {
        return false;
      }

      const session = marqueeSessionRef.current;

      if (session?.pointerId !== event.pointerId) {
        return false;
      }

      const { active, additive, root } = session;

      marqueeSessionRef.current = null;
      setMarqueeBox(null);

      const releaseEl = root === "viewport" ? viewportRef.current : stageRef.current;

      if (releaseEl) {
        try {
          releaseEl.releasePointerCapture(event.pointerId);
        } catch {
          /* capture may already be released */
        }
      }

      if (active) {
        applyMarqueeSelectionFromClient(session, event.clientX, event.clientY);
        suppressNextStageClickClearRef.current = true;
      } else if (!additive) {
        onSelect(null);
      }

      return true;
    },
    [
      applyMarqueeSelectionFromClient,
      onSelect,
      dragStateRef,
      elementDragPointerIdRef,
      stageRef,
      suppressNextStageClickClearRef,
      viewportRef,
    ],
  );

  return { abortMarqueeSession, finishMarqueeOnPointerUp, marqueeBox, marqueeSessionRef, updateMarqueeBoxFromClient };
}
