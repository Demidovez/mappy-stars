import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type EditorProject } from "@/entities/project";

import { ZOOM_HUD_MIN_PERCENT_OF_FIT } from "../utils/constants";
import { type ViewState } from "../utils/types";
import { clamp, computeFitZoom, resolveZoomHudMaxPercentOfFit } from "../utils/view-math";
import { panForZoomChangeAtViewportPivot } from "../utils/view-pivot-math";

interface UseCanvasZoomHudArgs {
  hudViewportSize: { h: number; w: number };
  isAuthenticated: boolean;
  project: EditorProject;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
  zoom: number;
  setPanX: (value: number) => void;
  setPanY: (value: number) => void;
  setZoom: (value: number) => void;
}

/** Zoom HUD percent model + slider/popover controls. */
export function useCanvasZoomHud({
  isAuthenticated,
  project,
  viewportRef,
  viewRef,
  zoom,
  hudViewportSize,
  setZoom,
  setPanX,
  setPanY,
}: UseCanvasZoomHudArgs) {
  const [zoomSliderOpen, setZoomSliderOpen] = useState(false);
  const zoomHudRef = useRef<HTMLDivElement | null>(null);
  const zoomHudMaxPercentOfFit = resolveZoomHudMaxPercentOfFit(isAuthenticated);

  useEffect(() => {
    if (!zoomSliderOpen) {
      return;
    }

    const onPointerDownCapture = (event: PointerEvent) => {
      const node = zoomHudRef.current;

      if (node && !node.contains(event.target as Node)) {
        setZoomSliderOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDownCapture, true);

    return () => document.removeEventListener("pointerdown", onPointerDownCapture, true);
  }, [zoomSliderOpen]);

  /**
   * Zoom HUD: percent relative to “fit to viewport” (100% = same as reset button).
   * Slider uses the same scale when the viewport size is known.
   */
  const zoomHudModel = useMemo(() => {
    const { w, h } = hudViewportSize;

    if (w < 8 || h < 8 || project.config.width <= 0 || project.config.height <= 0) {
      return { mode: "absolute" as const };
    }

    const fitZ = computeFitZoom(w, h, project.config.width, project.config.height);

    if (fitZ <= 1e-12) {
      return { mode: "absolute" as const };
    }

    return {
      mode: "fitRelative" as const,
      percent: clamp(Math.round((zoom / fitZ) * 100), ZOOM_HUD_MIN_PERCENT_OF_FIT, zoomHudMaxPercentOfFit),
    };
  }, [hudViewportSize, zoom, project.config.width, project.config.height, zoomHudMaxPercentOfFit]);

  const zoomPercentForHud =
    zoomHudModel.mode === "fitRelative"
      ? zoomHudModel.percent
      : clamp(Math.round(zoom * 100), ZOOM_HUD_MIN_PERCENT_OF_FIT, zoomHudMaxPercentOfFit);

  const applyZoomFromSliderPercent = useCallback(
    (percent: number) => {
      const el = viewportRef.current;

      if (!el) {
        return;
      }

      const pct = clamp(percent, ZOOM_HUD_MIN_PERCENT_OF_FIT, zoomHudMaxPercentOfFit);
      const newZoom = pct / 100;
      const r = el.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const cx = r.width / 2;
      const cy = r.height / 2;

      const newPan = panForZoomChangeAtViewportPivot({
        panX: px,
        panY: py,
        pivotX: cx,
        pivotY: cy,
        fromZoom: z,
        toZoom: newZoom,
        posterWidth: project.config.width,
        posterHeight: project.config.height,
      });

      viewRef.current = { zoom: newZoom, panX: newPan.panX, panY: newPan.panY };
      setZoom(newZoom);
      setPanX(newPan.panX);
      setPanY(newPan.panY);
    },
    [
      project.config.height,
      project.config.width,
      setPanX,
      setPanY,
      setZoom,
      viewRef,
      viewportRef,
      zoomHudMaxPercentOfFit,
    ],
  );

  const applyZoomFromHudPercentOfFit = useCallback(
    (percent: number) => {
      const el = viewportRef.current;

      if (!el) {
        return;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return;
      }

      const fitZ = computeFitZoom(r.width, r.height, project.config.width, project.config.height);

      if (fitZ <= 1e-12) {
        return;
      }

      const pct = clamp(percent, ZOOM_HUD_MIN_PERCENT_OF_FIT, zoomHudMaxPercentOfFit);
      const newZoom = (pct / 100) * fitZ;
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const cx = r.width / 2;
      const cy = r.height / 2;

      const newPan = panForZoomChangeAtViewportPivot({
        panX: px,
        panY: py,
        pivotX: cx,
        pivotY: cy,
        fromZoom: z,
        toZoom: newZoom,
        posterWidth: project.config.width,
        posterHeight: project.config.height,
      });

      viewRef.current = { zoom: newZoom, panX: newPan.panX, panY: newPan.panY };
      setZoom(newZoom);
      setPanX(newPan.panX);
      setPanY(newPan.panY);
    },
    [
      project.config.height,
      project.config.width,
      setPanX,
      setPanY,
      setZoom,
      viewRef,
      viewportRef,
      zoomHudMaxPercentOfFit,
    ],
  );

  const handleZoomPanelWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    event.stopPropagation();
  }, []);

  const handleZoomSliderChange = useCallback(
    (values: number[]) => {
      const next = values[0];

      if (next === undefined) {
        return;
      }

      const effectiveNext = isAuthenticated ? next : Math.min(next, zoomHudMaxPercentOfFit);

      if (zoomHudModel.mode === "fitRelative") {
        applyZoomFromHudPercentOfFit(effectiveNext);
      } else {
        applyZoomFromSliderPercent(effectiveNext);
      }
    },
    [isAuthenticated, zoomHudModel, applyZoomFromHudPercentOfFit, applyZoomFromSliderPercent, zoomHudMaxPercentOfFit],
  );

  const handleZoomPercentButtonClick = useCallback(() => {
    setZoomSliderOpen((open) => !open);
  }, []);

  return {
    handleZoomPanelWheel,
    handleZoomPercentButtonClick,
    handleZoomSliderChange,
    zoomHudRef,
    zoomPercentForHud,
    zoomSliderOpen,
  };
}
