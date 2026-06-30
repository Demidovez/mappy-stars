import { type RefObject, useEffect, useMemo } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { isPosterBackgroundSimilarToEditorSelectionAccent } from "@/shared/lib/color";

import { MARQUEE_STROKE, MARQUEE_STROKE_ON_BLUE_POSTER } from "../utils/constants";

interface UseCanvasModelArgs {
  layerOrderDragActiveId: null | string;
  layerOrderDragPreview: boolean;
  layerOrderPreviewElements: null | readonly EditorElement[];
  project: EditorProject;
  selectedElementIds: readonly string[];
  stageRef: RefObject<HTMLDivElement | null>;
}

/** Derived stacking model + selection chrome palette, plus the blur-on-deselect effect. */
export function useCanvasModel({
  project,
  selectedElementIds,
  layerOrderDragPreview,
  layerOrderDragActiveId,
  layerOrderPreviewElements,
  stageRef,
}: UseCanvasModelArgs) {
  const sortedElements = useMemo(() => {
    const showHiddenWhileLayerReorder = layerOrderDragPreview && layerOrderDragActiveId !== null;

    const source =
      layerOrderPreviewElements !== null
        ? [...layerOrderPreviewElements]
        : [...project.config.elements].sort((left, right) => left.layerOrder - right.layerOrder);

    const orderedForCanvas: EditorElement[] = [];

    for (const el of source) {
      const includeHiddenGhost = showHiddenWhileLayerReorder && el.id === layerOrderDragActiveId;

      if (el.visible !== false || includeHiddenGhost) {
        orderedForCanvas.push(el);
      }
    }

    return orderedForCanvas;
  }, [project.config.elements, layerOrderPreviewElements, layerOrderDragPreview, layerOrderDragActiveId]);

  /** Stack indices from persisted order; used for translateZ so non-dragged layers stay stable during list reorder preview. */
  const committedVisibleStackIndexById = useMemo(() => {
    const ordered = [...project.config.elements]
      .filter((element) => element.visible !== false)
      .sort((left, right) => left.layerOrder - right.layerOrder);

    const map = new Map<string, number>();

    ordered.forEach((el, index) => {
      map.set(el.id, index);
    });

    return map;
  }, [project.config.elements]);

  const selectedIdSet = useMemo(() => new Set(selectedElementIds), [selectedElementIds]);

  const selectionChromeLight = useMemo(
    () => isPosterBackgroundSimilarToEditorSelectionAccent(project.config.background.color),
    [project.config.background.color],
  );

  const marqueeStroke = selectionChromeLight ? MARQUEE_STROKE_ON_BLUE_POSTER : MARQUEE_STROKE;

  useEffect(() => {
    if (selectedElementIds.length > 0) {
      return;
    }

    const stage = stageRef.current;

    if (!stage) {
      return;
    }

    const ae = document.activeElement;

    if (!(ae instanceof HTMLElement)) {
      return;
    }

    if (ae === stage || stage.contains(ae)) {
      ae.blur();
    }
  }, [selectedElementIds, stageRef]);

  return { committedVisibleStackIndexById, marqueeStroke, selectedIdSet, selectionChromeLight, sortedElements };
}
