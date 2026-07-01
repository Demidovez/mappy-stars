import { type RefObject, useLayoutEffect, useRef } from "react";

import { type EditorProject } from "@/entities/project";

import { LAYER_ORDER_DRAG_FIT_ZOOM_FACTOR, MAX_ZOOM, MIN_ZOOM } from "../utils/constants";
import { computeDisplayScale } from "../utils/display-scale";
import { type ViewState } from "../utils/types";
import { clamp, computeFitFromViewportRect } from "../utils/view-math";

interface UseLayerOrderDragFitArgs {
  layerOrderDragPreview: boolean;
  project: EditorProject;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  setPanX: (value: number) => void;
  setPanY: (value: number) => void;
  setZoom: (value: number) => void;
}

/** Auto-fits (and zooms out slightly) the tilted poster while reordering layers, restoring the prior view after. */
export function useLayerOrderDragFit({
  layerOrderDragPreview,
  project,
  viewRef,
  viewportRef,
  setZoom,
  setPanX,
  setPanY,
}: UseLayerOrderDragFitArgs) {
  /** Avoid re-fitting on every frame while layer-order drag preview stays active. */
  const layerOrderDragFitLatchRef = useRef(false);
  /** View before auto-fit on layer-order drag; restored when drag preview ends. */
  const viewBeforeLayerOrderDragRef = useRef<null | ViewState>(null);

  useLayoutEffect(() => {
    if (!layerOrderDragPreview) {
      layerOrderDragFitLatchRef.current = false;

      const snap = viewBeforeLayerOrderDragRef.current;

      if (snap !== null) {
        viewBeforeLayerOrderDragRef.current = null;
        viewRef.current = { zoom: snap.zoom, panX: snap.panX, panY: snap.panY };
        setZoom(snap.zoom);
        setPanX(snap.panX);
        setPanY(snap.panY);
      }

      return;
    }

    if (layerOrderDragFitLatchRef.current) {
      return;
    }

    viewBeforeLayerOrderDragRef.current = {
      zoom: viewRef.current.zoom,
      panX: viewRef.current.panX,
      panY: viewRef.current.panY,
    };

    const applyFit = (): boolean => {
      const el = viewportRef.current;

      if (!el) {
        return false;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return false;
      }

      const next = computeFitFromViewportRect(r, project.config.width, project.config.height);
      const zoomFit = clamp(next.zoom * LAYER_ORDER_DRAG_FIT_ZOOM_FACTOR, MIN_ZOOM, MAX_ZOOM);
      const displayScale = computeDisplayScale(project.config.width, project.config.height);
      const panXFit = (r.width - project.config.width * displayScale * zoomFit) / 2;
      const panYFit = (r.height - project.config.height * displayScale * zoomFit) / 2;

      layerOrderDragFitLatchRef.current = true;
      viewRef.current = { zoom: zoomFit, panX: panXFit, panY: panYFit };
      setZoom(zoomFit);
      setPanX(panXFit);
      setPanY(panYFit);

      return true;
    };

    if (applyFit()) {
      return;
    }

    const id = requestAnimationFrame(() => {
      applyFit();
    });

    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [
    layerOrderDragPreview,
    project.config.height,
    project.config.width,
    viewRef,
    viewportRef,
    setZoom,
    setPanX,
    setPanY,
  ]);
}
