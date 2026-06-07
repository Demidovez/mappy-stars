import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type EditorProject } from "@/entities/project";

import { ZOOM_HUD_MAX_PERCENT_OF_FIT, ZOOM_HUD_MIN_PERCENT_OF_FIT } from "../utils/constants";
import { type ViewState } from "../utils/types";
import { clamp, computeFitZoom } from "../utils/view-math";

interface UseCanvasZoomHudArgs {
  hudViewportSize: { h: number; w: number };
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

    if (w < 8 || h < 8 || project.posterWidth <= 0 || project.posterHeight <= 0) {
      return { mode: "absolute" as const };
    }

    const fitZ = computeFitZoom(w, h, project.posterWidth, project.posterHeight);

    if (fitZ <= 1e-12) {
      return { mode: "absolute" as const };
    }

    return {
      mode: "fitRelative" as const,
      percent: clamp(Math.round((zoom / fitZ) * 100), ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT),
    };
  }, [hudViewportSize, zoom, project.posterWidth, project.posterHeight]);

  const zoomPercentForHud =
    zoomHudModel.mode === "fitRelative"
      ? zoomHudModel.percent
      : clamp(Math.round(zoom * 100), ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT);

  const applyZoomFromSliderPercent = useCallback(
    (percent: number) => {
      const el = viewportRef.current;

      if (!el) {
        return;
      }

      const pct = clamp(percent, ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT);
      const newZoom = pct / 100;
      const r = el.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const cx = r.width / 2;
      const cy = r.height / 2;
      const ox = (cx - px) / z;
      const oy = (cy - py) / z;
      const newPanX = cx - ox * newZoom;
      const newPanY = cy - oy * newZoom;

      viewRef.current = { zoom: newZoom, panX: newPanX, panY: newPanY };
      setZoom(newZoom);
      setPanX(newPanX);
      setPanY(newPanY);
    },
    [setPanX, setPanY, setZoom, viewRef, viewportRef],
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

      const fitZ = computeFitZoom(r.width, r.height, project.posterWidth, project.posterHeight);

      if (fitZ <= 1e-12) {
        return;
      }

      const pct = clamp(percent, ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT);
      const newZoom = (pct / 100) * fitZ;
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const cx = r.width / 2;
      const cy = r.height / 2;
      const ox = (cx - px) / z;
      const oy = (cy - py) / z;
      const newPanX = cx - ox * newZoom;
      const newPanY = cy - oy * newZoom;

      viewRef.current = { zoom: newZoom, panX: newPanX, panY: newPanY };
      setZoom(newZoom);
      setPanX(newPanX);
      setPanY(newPanY);
    },
    [project.posterHeight, project.posterWidth, setPanX, setPanY, setZoom, viewRef, viewportRef],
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

      if (zoomHudModel.mode === "fitRelative") {
        applyZoomFromHudPercentOfFit(next);
      } else {
        applyZoomFromSliderPercent(next);
      }
    },
    [zoomHudModel, applyZoomFromHudPercentOfFit, applyZoomFromSliderPercent],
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
