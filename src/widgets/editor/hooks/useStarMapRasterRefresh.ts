import { type RefObject, useCallback, useEffect, useMemo, useRef } from "react";

import { type EditorAction, type EditorElement, type EditorState, type StarMapElement } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";

const STAR_MAP_CIRCLE_SIZE_DEBOUNCE_MS = 300;

type StarMapRasterRefreshParams = {
  pendingStarMapRasterRefreshRef: RefObject<boolean>;
  sessionRef: RefObject<unknown>;
  state: EditorState;
  stateRef: RefObject<EditorState>;
  dispatchRaw: (action: EditorAction) => void;
};

/**
 * Flags a server-side SVG raster refresh after circle star-map resizes settle (debounced),
 * and exposes the resize commands the canvas calls. The flag is consumed by the next save.
 */
export function useStarMapRasterRefresh({
  state,
  stateRef,
  sessionRef,
  dispatchRaw,
  pendingStarMapRasterRefreshRef,
}: StarMapRasterRefreshParams) {
  const circleStarMapLayoutSig = useMemo(() => {
    return state.project.config.elements
      .filter((e): e is StarMapElement => e.type === "star-map" && normalizeStarMapConfig(e.config).shape === "circle")
      .map((e) => `${e.id}:${Math.round(e.width)}x${Math.round(e.height)}`)
      .sort()
      .join("|");
  }, [state.project.config.elements]);

  const starMapCircleSizeDebounceSkipRef = useRef(true);

  useEffect(() => {
    starMapCircleSizeDebounceSkipRef.current = true;
  }, [state.project.id]);

  useEffect(() => {
    if (starMapCircleSizeDebounceSkipRef.current) {
      starMapCircleSizeDebounceSkipRef.current = false;

      return;
    }

    const timer = window.setTimeout(() => {
      if (!sessionRef.current) {
        return;
      }

      const proj = stateRef.current.project;

      if (!stateRef.current.isDirty) {
        return;
      }

      const hasCircleStarMap = proj.config.elements.some(
        (e) => e.type === "star-map" && normalizeStarMapConfig(e.config).shape === "circle",
      );

      if (!hasCircleStarMap) {
        return;
      }

      // Do not call flushSave here — it skips the quiet period and "Saving…" footer.
      // Autosave is already scheduled by the project dirty effect; we only flag raster refresh.
      pendingStarMapRasterRefreshRef.current = true;
    }, STAR_MAP_CIRCLE_SIZE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [circleStarMapLayoutSig, sessionRef, stateRef, pendingStarMapRasterRefreshRef]);

  const onStarMapResize = useCallback(
    (elementId: string, patch: Partial<EditorElement>) => {
      dispatchRaw({ type: "resizeElement", elementId, patch });
    },
    [dispatchRaw],
  );

  const onStarMapResizeGestureEnd = useCallback(() => {
    pendingStarMapRasterRefreshRef.current = true;
  }, [pendingStarMapRasterRefreshRef]);

  return useMemo(() => ({ onStarMapResize, onStarMapResizeGestureEnd }), [onStarMapResize, onStarMapResizeGestureEnd]);
}
