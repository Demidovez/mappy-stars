import { type RefObject, useCallback, useMemo, useRef, useState } from "react";

import { type EditorAction, type EditorState } from "@/entities/project";
import { trackUmamiEvent } from "@/shared/lib/umami";

import {
  type RevealInspectorSectionParams,
  type RevealInspectorSectionRequest,
} from "../inspector/inspector-section-targets";

type EditorSelectionParams = {
  stateRef: RefObject<EditorState>;
  dispatchWithHistory: (action: EditorAction) => void;
};

/**
 * Selection commands shared by the layer list, canvas clicks and marquee, plus reveal
 * requests: layer list scroll after canvas selection, canvas pan after layer-list selection.
 */
export function useEditorSelection({ stateRef, dispatchWithHistory }: EditorSelectionParams) {
  const revealLayerListSeqRef = useRef(0);
  const revealCanvasSelectionSeqRef = useRef(0);
  const revealInspectorSectionSeqRef = useRef(0);

  const [revealLayerListRequest, setRevealLayerListRequest] = useState<null | {
    elementId: string;
    requestId: number;
  }>(null);

  const [revealCanvasSelectionRequest, setRevealCanvasSelectionRequest] = useState<null | {
    elementId: string;
    requestId: number;
  }>(null);

  const [revealInspectorSectionRequest, setRevealInspectorSectionRequest] =
    useState<null | RevealInspectorSectionRequest>(null);

  const applySelection = useCallback(
    (elementIds: string[], revealLayerId: null | string) => {
      const prev = stateRef.current.selectedElementIds;
      const changed = elementIds.length !== prev.length || elementIds.some((id, index) => id !== prev[index]);

      dispatchWithHistory({ type: "setSelection", elementIds });

      if (changed) {
        trackUmamiEvent("canvas_select", { count: elementIds.length });
      }

      if (revealLayerId !== null) {
        revealLayerListSeqRef.current += 1;
        setRevealLayerListRequest({
          elementId: revealLayerId,
          requestId: revealLayerListSeqRef.current,
        });
      }
    },
    [dispatchWithHistory, stateRef],
  );

  const requestRevealCanvasSelection = useCallback((elementId: string) => {
    revealCanvasSelectionSeqRef.current += 1;
    setRevealCanvasSelectionRequest({
      elementId,
      requestId: revealCanvasSelectionSeqRef.current,
    });
  }, []);

  const requestRevealInspectorSection = useCallback((params: RevealInspectorSectionParams) => {
    revealInspectorSectionSeqRef.current += 1;
    setRevealInspectorSectionRequest({
      ...params,
      requestId: revealInspectorSectionSeqRef.current,
    });
  }, []);

  const handleLayerSelect = useCallback(
    (elementId: string, additive: boolean) => {
      if (!additive) {
        applySelection([elementId], null);
        requestRevealCanvasSelection(elementId);

        return;
      }

      const cur = stateRef.current.selectedElementIds;
      const next = new Set(cur);

      if (next.has(elementId)) {
        next.delete(elementId);
      } else {
        next.add(elementId);
      }

      applySelection([...next], null);
    },
    [applySelection, requestRevealCanvasSelection, stateRef],
  );

  const handleCanvasSelect = useCallback(
    (elementId: null | string, additive = false) => {
      if (elementId === null) {
        const prev = stateRef.current.selectedElementIds;

        if (prev.length > 0) {
          trackUmamiEvent("canvas_select", { count: 0 });
        }

        dispatchWithHistory({ type: "setSelection", elementIds: [] });

        return;
      }

      if (!additive) {
        applySelection([elementId], elementId);

        return;
      }

      const cur = stateRef.current.selectedElementIds;
      const next = new Set(cur);

      if (next.has(elementId)) {
        next.delete(elementId);
      } else {
        next.add(elementId);
      }

      applySelection([...next], null);
    },
    [applySelection, dispatchWithHistory, stateRef],
  );

  const handleMarqueeSelect = useCallback(
    (elementIds: readonly string[], additive: boolean, additiveMergeBase?: null | readonly string[]) => {
      const ids = [...elementIds];

      if (additive) {
        const base = additiveMergeBase ?? stateRef.current.selectedElementIds;
        const next = new Set(base);

        for (const id of ids) {
          next.add(id);
        }

        applySelection([...next], null);

        return;
      }

      applySelection(ids, ids[0] ?? null);
    },
    [applySelection, stateRef],
  );

  const handleRevealCanvasSelectionRequestHandled = useCallback(() => {
    setRevealCanvasSelectionRequest(null);
  }, []);

  const handleRevealLayerListRequestHandled = useCallback(() => {
    setRevealLayerListRequest(null);
  }, []);

  const handleRevealInspectorSectionRequestHandled = useCallback(() => {
    setRevealInspectorSectionRequest(null);
  }, []);

  const handleClearSelection = useCallback(() => {
    handleCanvasSelect(null);
  }, [handleCanvasSelect]);

  return useMemo(
    () => ({
      revealCanvasSelectionRequest,
      revealInspectorSectionRequest,
      revealLayerListRequest,
      handleRevealCanvasSelectionRequestHandled,
      handleRevealInspectorSectionRequestHandled,
      handleRevealLayerListRequestHandled,
      handleLayerSelect,
      handleCanvasSelect,
      handleMarqueeSelect,
      handleClearSelection,
      requestRevealCanvasSelection,
      requestRevealInspectorSection,
    }),
    [
      revealCanvasSelectionRequest,
      revealInspectorSectionRequest,
      revealLayerListRequest,
      handleRevealCanvasSelectionRequestHandled,
      handleRevealInspectorSectionRequestHandled,
      handleRevealLayerListRequestHandled,
      handleLayerSelect,
      handleCanvasSelect,
      handleMarqueeSelect,
      handleClearSelection,
      requestRevealCanvasSelection,
      requestRevealInspectorSection,
    ],
  );
}
