import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { ALIGN_SNAP_SCREEN_PX } from "../utils/constants";
import { computeEffectiveScaleForPoster } from "../utils/display-scale";
import { collectInitialPositions, computeDragMemberIds, resolveDragTargetElement } from "../utils/drag";
import { buildAlignmentTargets, snapScalarAxis } from "../utils/element-geometry";
import { type AlignmentGuides, type DragState, type ViewState } from "../utils/types";
import { clientToPoster } from "../utils/view-math";

interface UseElementDragArgs {
  elementDragPointerIdRef: RefObject<null | number>;
  project: EditorProject;
  selectedElementIds: readonly string[];
  selectedIdSet: ReadonlySet<string>;
  sortedElements: readonly EditorElement[];
  spaceHeld: boolean;
  suppressViewportLostCaptureRef: RefObject<boolean>;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  onMoveElements: (moves: ReadonlyArray<{ elementId: string; x: number; y: number }>) => void;
  onSelect: (elementId: null | string, additive?: boolean) => void;
  onCanvasElementDragEnd?: (scheduleAutosave: boolean) => void;
  onCanvasElementDragStart?: () => void;
  onMoveGestureStart?: () => void;
}

/** Move gesture for one or more selected layers (with Figma-style alignment snapping). */
export function useElementDrag({
  project,
  selectedElementIds,
  selectedIdSet,
  sortedElements,
  spaceHeld,
  viewportRef,
  viewRef,
  elementDragPointerIdRef,
  suppressViewportLostCaptureRef,
  onSelect,
  onMoveElements,
  onMoveGestureStart,
  onCanvasElementDragStart,
  onCanvasElementDragEnd,
}: UseElementDragArgs) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuides | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const moveHistoryPrimedRef = useRef(false);

  useLayoutEffect(() => {
    dragStateRef.current = dragState;
  }, [dragState]);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const ds = dragStateRef.current;

      if (!ds || !viewportRef.current) {
        return;
      }

      if (!moveHistoryPrimedRef.current) {
        moveHistoryPrimedRef.current = true;
        onMoveGestureStart?.();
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

      const rawX = p.x - ds.offsetX;
      const rawY = p.y - ds.offsetY;
      const dragged = project.config.elements.find((e) => e.id === ds.primaryId);
      const startPrimary = ds.initialPositions[ds.primaryId];

      if (!startPrimary) {
        setAlignmentGuides(null);

        return;
      }

      let primaryX = rawX;
      let primaryY = rawY;

      const pointerOnPoster = p.x >= 0 && p.x <= project.config.width && p.y >= 0 && p.y <= project.config.height;

      if (dragged && pointerOnPoster) {
        const excludeDragGroup = new Set(ds.memberIds);
        const effectiveScale = computeEffectiveScaleForPoster(z, project.config.width, project.config.height);
        const threshold = ALIGN_SNAP_SCREEN_PX / effectiveScale;

        const { xs, ys } = buildAlignmentTargets(
          project.config.elements,
          excludeDragGroup,
          project.config.width,
          project.config.height,
        );

        const sx = snapScalarAxis(rawX, dragged.width, xs, threshold);
        const sy = snapScalarAxis(rawY, dragged.height, ys, threshold);

        primaryX = sx.value;
        primaryY = sy.value;
        setAlignmentGuides({ verticalX: sx.guide, horizontalY: sy.guide });
      } else {
        setAlignmentGuides(null);
      }

      const dx = primaryX - startPrimary.x;
      const dy = primaryY - startPrimary.y;

      const moves = ds.memberIds
        .map((id) => {
          const start = ds.initialPositions[id];

          if (!start) {
            return null;
          }

          return { elementId: id, x: start.x + dx, y: start.y + dy };
        })
        .filter((m): m is { elementId: string; x: number; y: number } => m !== null);

      if (moves.length > 0) {
        onMoveElements(moves);
      }
    },
    [
      onMoveGestureStart,
      onMoveElements,
      project.config.elements,
      project.config.width,
      project.config.height,
      viewRef,
      viewportRef,
    ],
  );

  const endElementDrag = useCallback(
    (scheduleAutosave = true) => {
      const capturePid = elementDragPointerIdRef.current;

      if (capturePid !== null && viewportRef.current) {
        suppressViewportLostCaptureRef.current = true;

        try {
          viewportRef.current.releasePointerCapture(capturePid);
        } catch {
          /* capture may already be released */
        } finally {
          suppressViewportLostCaptureRef.current = false;
        }
      }

      elementDragPointerIdRef.current = null;

      const hadDrag = dragStateRef.current !== null;

      dragStateRef.current = null;

      if (hadDrag) {
        trackUmamiEvent("canvas_element_move");
        onCanvasElementDragEnd?.(scheduleAutosave);
      }

      moveHistoryPrimedRef.current = false;
      setDragState(null);
      setAlignmentGuides(null);
    },
    [onCanvasElementDragEnd, elementDragPointerIdRef, suppressViewportLostCaptureRef, viewportRef],
  );

  const handleLayerPointerDown = useCallback(
    (element: EditorElement, event: ReactPointerEvent<HTMLDivElement | SVGRectElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();

      const additive = event.metaKey || event.ctrlKey;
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

      // When several selected layers overlap, prefer dragging the topmost hit
      // among the selection. Do not steal pointer targets from an unselected
      // layer that is visually above a selected one (DOM hit target is `element`).
      const dragTargetElement =
        !additive && selectedElementIds.length > 0 && selectedIdSet.has(element.id)
          ? resolveDragTargetElement(element, p, {
              elements: project.config.elements,
              selectedElementIds,
              sortedElements,
            })
          : element;

      const memberIds = computeDragMemberIds(
        element,
        dragTargetElement,
        additive,
        selectedElementIds,
        project.config.elements,
        onSelect,
      );

      if (memberIds.length === 0) {
        return;
      }

      if (!memberIds.includes(dragTargetElement.id)) {
        return;
      }

      const initialPositions = collectInitialPositions(memberIds, project.config.elements);

      const nextDrag: DragState = {
        primaryId: dragTargetElement.id,
        offsetX: p.x - dragTargetElement.x,
        offsetY: p.y - dragTargetElement.y,
        memberIds,
        initialPositions,
      };

      dragStateRef.current = nextDrag;
      onCanvasElementDragStart?.();
      setDragState(nextDrag);
      elementDragPointerIdRef.current = event.pointerId;

      try {
        viewportRef.current.setPointerCapture(event.pointerId);
      } catch {
        /* capture may fail in edge environments */
      }
    },
    [
      spaceHeld,
      selectedElementIds,
      selectedIdSet,
      sortedElements,
      project.config.elements,
      project.config.width,
      project.config.height,
      onSelect,
      onCanvasElementDragStart,
      elementDragPointerIdRef,
      viewRef,
      viewportRef,
    ],
  );

  return { alignmentGuides, dragState, dragStateRef, endElementDrag, handleLayerPointerDown, handlePointerMove };
}
