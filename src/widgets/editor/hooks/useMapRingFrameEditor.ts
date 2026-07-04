import { useEffect, useMemo, useState } from "react";

import { type EditorState } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";

/**
 * Holds which star-map ring frame the inspector is editing and clears it whenever the selection
 * changes away from that element or the frame/element no longer exists.
 */
export function useMapRingFrameEditor(state: EditorState) {
  const [mapRingFrameEditor, setMapRingFrameEditor] = useState<null | {
    elementId: string;
    frameId: string;
  }>(null);

  useEffect(() => {
    if (state.selectedElementIds.length !== 1) {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });

      return;
    }

    const selId = state.selectedElementIds[0];

    if (mapRingFrameEditor && mapRingFrameEditor.elementId !== selId) {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });
    }
  }, [state.selectedElementIds, mapRingFrameEditor]);

  useEffect(() => {
    if (!mapRingFrameEditor) {
      return;
    }

    const el = state.project.config.elements.find((e) => e.id === mapRingFrameEditor.elementId);

    if (el?.type !== "star-map") {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });

      return;
    }

    const frames = normalizeStarMapConfig(el.config).mapRingFrames;

    if (!frames.some((f) => f.id === mapRingFrameEditor.frameId)) {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });
    }
  }, [state.project.config.elements, mapRingFrameEditor]);

  return useMemo(() => ({ mapRingFrameEditor, setMapRingFrameEditor }), [mapRingFrameEditor, setMapRingFrameEditor]);
}
