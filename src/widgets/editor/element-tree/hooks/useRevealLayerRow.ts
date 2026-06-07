import { useCallback, useEffect, useRef } from "react";

type PanelTab = "add" | "layers";

type RevealLayerRowParams = {
  hasLayers: boolean;
  panelTab: PanelTab;
  revealLayerListRequest: null | { elementId: string; requestId: number };
  setPanelTab: (tab: PanelTab) => void;
  onRevealLayerListRequestHandled?: () => void;
};

/**
 * Tracks layer-row DOM nodes and, when a reveal is requested after a canvas selection,
 * switches to the Layers tab and scrolls the matching row into view.
 */
export function useRevealLayerRow({
  revealLayerListRequest,
  hasLayers,
  panelTab,
  setPanelTab,
  onRevealLayerListRequestHandled,
}: RevealLayerRowParams) {
  const layerRowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const registerLayerRowRef = useCallback((elementId: string, node: HTMLDivElement | null) => {
    if (node) {
      layerRowRefs.current.set(elementId, node);
    } else {
      layerRowRefs.current.delete(elementId);
    }
  }, []);

  useEffect(() => {
    if (revealLayerListRequest === null || !hasLayers) {
      return;
    }

    setPanelTab("layers");
  }, [revealLayerListRequest, hasLayers, setPanelTab]);

  useEffect(() => {
    if (
      revealLayerListRequest === null ||
      !hasLayers ||
      panelTab !== "layers" ||
      onRevealLayerListRequestHandled === undefined
    ) {
      return;
    }

    const { elementId } = revealLayerListRequest;

    let aborted = false;
    let finished = false;

    const finish = () => {
      if (finished) {
        return;
      }

      finished = true;
      onRevealLayerListRequestHandled();
    };

    const id1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (aborted) {
          return;
        }

        const node = layerRowRefs.current.get(elementId);

        if (node) {
          node.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }

        finish();
      });
    });

    return () => {
      aborted = true;
      window.cancelAnimationFrame(id1);

      if (!finished) {
        finish();
      }
    };
  }, [revealLayerListRequest, panelTab, onRevealLayerListRequestHandled, hasLayers]);

  return { registerLayerRowRef };
}
