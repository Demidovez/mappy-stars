import { type RefObject, useEffect } from "react";

import { type EditorProject } from "@/entities/project";

import { selectionBoundsInPoster } from "../utils/selection-bounds";
import { type ViewState } from "../utils/types";
import { areBoundsVisibleInViewport, computePanToCenterBoundsInViewport } from "../utils/view-math";

type RevealCanvasSelectionParams = {
  project: EditorProject;
  revealCanvasSelectionRequest: null | { elementId: string; requestId: number };
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  setPanX: (value: number) => void;
  setPanY: (value: number) => void;
  onRevealCanvasSelectionRequestHandled?: () => void;
};

/**
 * After a layer-list selection, pans the canvas to center the element when it is
 * outside the viewport (zoom unchanged).
 */
export function useRevealCanvasSelection({
  revealCanvasSelectionRequest,
  project,
  viewportRef,
  viewRef,
  setPanX,
  setPanY,
  onRevealCanvasSelectionRequestHandled,
}: RevealCanvasSelectionParams) {
  useEffect(() => {
    if (revealCanvasSelectionRequest === null || onRevealCanvasSelectionRequestHandled === undefined) {
      return;
    }

    const { elementId } = revealCanvasSelectionRequest;
    const element = project.config.elements.find((candidate) => candidate.id === elementId);

    if (element === undefined) {
      onRevealCanvasSelectionRequestHandled();

      return;
    }

    let aborted = false;
    let finished = false;

    const finish = () => {
      if (finished) {
        return;
      }

      finished = true;
      onRevealCanvasSelectionRequestHandled();
    };

    const frameId = window.requestAnimationFrame(() => {
      if (aborted) {
        return;
      }

      const viewport = viewportRef.current;

      if (viewport === null) {
        finish();

        return;
      }

      const rect = viewport.getBoundingClientRect();

      if (rect.width < 8 || rect.height < 8) {
        finish();

        return;
      }

      const { zoom, panX, panY } = viewRef.current;
      const bounds = selectionBoundsInPoster(element);

      const viewportArgs = {
        boundsBottom: bounds.bottom,
        boundsLeft: bounds.left,
        boundsRight: bounds.right,
        boundsTop: bounds.top,
        panX,
        panY,
        viewportHeight: rect.height,
        viewportWidth: rect.width,
        zoom,
        posterWidth: project.config.width,
        posterHeight: project.config.height,
      };

      if (areBoundsVisibleInViewport(viewportArgs)) {
        finish();

        return;
      }

      const nextPan = computePanToCenterBoundsInViewport(viewportArgs);

      viewRef.current = { zoom, panX: nextPan.panX, panY: nextPan.panY };
      setPanX(nextPan.panX);
      setPanY(nextPan.panY);
      finish();
    });

    return () => {
      aborted = true;
      window.cancelAnimationFrame(frameId);

      if (!finished) {
        finish();
      }
    };
  }, [
    onRevealCanvasSelectionRequestHandled,
    project.config.elements,
    project.config.width,
    project.config.height,
    revealCanvasSelectionRequest,
    setPanX,
    setPanY,
    viewRef,
    viewportRef,
  ]);
}
