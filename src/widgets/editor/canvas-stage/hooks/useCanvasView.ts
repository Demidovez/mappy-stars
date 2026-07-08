import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { type EditorProject } from "@/entities/project";

import { ZOOM_WHEEL_SENSITIVITY } from "../utils/constants";
import { trackCanvasZoomWheel } from "../utils/track-canvas-zoom";
import { type ViewportPanDrag, type ViewState } from "../utils/types";
import {
  clampZoomToFitHudRange,
  computeFitFromViewportRect,
  resolveZoomHudMaxPercentOfFit,
  spaceKeyActivatesCanvasPan,
} from "../utils/view-math";
import { panForZoomChangeAtViewportPivot } from "../utils/view-pivot-math";

interface UseCanvasViewArgs {
  isAuthenticated: boolean;
  project: EditorProject;
  viewportRef: RefObject<HTMLDivElement | null>;
  viewRef: RefObject<ViewState>;
}

/** Owns zoom/pan state + viewRef sync, fit-to-viewport, wheel zoom/pan, space-to-pan, and viewport panning. */
export function useCanvasView({ isAuthenticated, project, viewRef, viewportRef }: UseCanvasViewArgs) {
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [viewportPanPointerId, setViewportPanPointerId] = useState<null | number>(null);
  const [hudViewportSize, setHudViewportSize] = useState<{ h: number; w: number }>({ w: 0, h: 0 });
  const [readyFitKey, setReadyFitKey] = useState<null | string>(null);
  const fittedForRef = useRef<null | string>(null);
  const panDragRef = useRef<null | ViewportPanDrag>(null);
  const viewFitKey = `${project.id}:${project.config.width}x${project.config.height}`;
  const isViewReady = readyFitKey === viewFitKey;
  const zoomHudMaxPercentOfFit = resolveZoomHudMaxPercentOfFit(isAuthenticated);

  useLayoutEffect(() => {
    viewRef.current = { zoom, panX, panY };
  }, [zoom, panX, panY, viewRef]);

  useLayoutEffect(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const fitKey = viewFitKey;

    const tryFit = () => {
      if (fittedForRef.current === fitKey) {
        return;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return;
      }

      const next = computeFitFromViewportRect(r, project.config.width, project.config.height);

      fittedForRef.current = fitKey;
      // Sync before clampToHudZoom in the same frame — stale zoom=1 would clamp to HUD max (1000%).
      viewRef.current = { zoom: next.zoom, panX: next.panX, panY: next.panY };
      setReadyFitKey(fitKey);
      setZoom(next.zoom);
      setPanX(next.panX);
      setPanY(next.panY);
    };

    const clampToHudZoom = () => {
      if (fittedForRef.current !== fitKey) {
        return;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return;
      }

      const v = viewRef.current;

      const nextZ = clampZoomToFitHudRange(
        v.zoom,
        r.width,
        r.height,
        project.config.width,
        project.config.height,
        zoomHudMaxPercentOfFit,
      );

      if (Math.abs(nextZ - v.zoom) <= 1e-9) {
        return;
      }

      const cx = r.width / 2;
      const cy = r.height / 2;

      const newPan = panForZoomChangeAtViewportPivot({
        panX: v.panX,
        panY: v.panY,
        pivotX: cx,
        pivotY: cy,
        fromZoom: v.zoom,
        toZoom: nextZ,
        posterWidth: project.config.width,
        posterHeight: project.config.height,
      });

      viewRef.current = { zoom: nextZ, panX: newPan.panX, panY: newPan.panY };
      setZoom(nextZ);
      setPanX(newPan.panX);
      setPanY(newPan.panY);
    };

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();

        setHudViewportSize({ w: r.width, h: r.height });
        tryFit();
        clampToHudZoom();
      });
    });

    ro.observe(el);
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();

      setHudViewportSize({ w: r.width, h: r.height });
      tryFit();
      clampToHudZoom();
    });

    return () => ro.disconnect();
  }, [project.config.height, project.config.width, viewFitKey, viewRef, viewportRef, zoomHudMaxPercentOfFit]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      if (!spaceKeyActivatesCanvasPan(event.target, viewportRef.current)) {
        return;
      }

      event.preventDefault();
      setSpaceHeld(true);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      setSpaceHeld(false);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [viewportRef]);

  useEffect(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      const rect = el.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      let deltaX = event.deltaX;
      let deltaY = event.deltaY;

      if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
        deltaX *= 16;
        deltaY *= 16;
      } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
        deltaX *= rect.width;
        deltaY *= rect.height;
      }

      const zoomGesture = event.ctrlKey || event.metaKey;

      if (zoomGesture) {
        event.preventDefault();

        const mx = event.clientX - rect.left;
        const my = event.clientY - rect.top;
        const factor = Math.exp(-deltaY * ZOOM_WHEEL_SENSITIVITY);

        const newZoom = clampZoomToFitHudRange(
          z * factor,
          rect.width,
          rect.height,
          project.config.width,
          project.config.height,
          zoomHudMaxPercentOfFit,
        );

        const newPan = panForZoomChangeAtViewportPivot({
          panX: px,
          panY: py,
          pivotX: mx,
          pivotY: my,
          fromZoom: z,
          toZoom: newZoom,
          posterWidth: project.config.width,
          posterHeight: project.config.height,
        });

        viewRef.current = { zoom: newZoom, panX: newPan.panX, panY: newPan.panY };
        setZoom(newZoom);
        setPanX(newPan.panX);
        setPanY(newPan.panY);
        trackCanvasZoomWheel();

        return;
      }

      event.preventDefault();

      const nextPanX = px - deltaX;
      const nextPanY = py - deltaY;

      viewRef.current = { zoom: z, panX: nextPanX, panY: nextPanY };
      setPanX(nextPanX);
      setPanY(nextPanY);
    };

    el.addEventListener("wheel", onWheel, { passive: false });

    return () => el.removeEventListener("wheel", onWheel);
  }, [project.config.height, project.config.width, viewRef, viewportRef, zoomHudMaxPercentOfFit]);

  const endViewportPan = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = panDragRef.current;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    panDragRef.current = null;
    setViewportPanPointerId(null);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* capture may already be released */
    }
  }, []);

  const applyFitToViewport = useCallback(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const r = el.getBoundingClientRect();

    if (r.width < 8 || r.height < 8) {
      return;
    }

    const next = computeFitFromViewportRect(r, project.config.width, project.config.height);
    const fitKey = `${project.id}:${project.config.width}x${project.config.height}`;

    fittedForRef.current = fitKey;
    viewRef.current = { zoom: next.zoom, panX: next.panX, panY: next.panY };
    setReadyFitKey(fitKey);
    setZoom(next.zoom);
    setPanX(next.panX);
    setPanY(next.panY);
  }, [project.id, project.config.height, project.config.width, viewRef, viewportRef]);

  return {
    applyFitToViewport,
    endViewportPan,
    hudViewportSize,
    isViewReady,
    panDragRef,
    panX,
    panY,
    setPanX,
    setPanY,
    setViewportPanPointerId,
    setZoom,
    spaceHeld,
    viewportPanPointerId,
    zoom,
  };
}
