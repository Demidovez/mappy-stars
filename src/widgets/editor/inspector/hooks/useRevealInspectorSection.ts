import { useCallback, useEffect, useRef, useState } from "react";

import { type InspectorSectionId, type RevealInspectorSectionRequest } from "../inspector-section-targets";

type UseRevealInspectorSectionParams = {
  revealInspectorSectionRequest: null | RevealInspectorSectionRequest;
  selectedElementCount: number;
  selectedElementId: null | string;
  onRevealInspectorSectionRequestHandled?: () => void;
};

/**
 * Tracks inspector section cards and, when a reveal is requested, scrolls the
 * matching section into view after selection state has caught up.
 */
export function useRevealInspectorSection({
  revealInspectorSectionRequest,
  selectedElementCount,
  selectedElementId,
  onRevealInspectorSectionRequestHandled,
}: UseRevealInspectorSectionParams) {
  const sectionRefs = useRef<Map<InspectorSectionId, HTMLDivElement>>(new Map());

  const [highlightState, setHighlightState] = useState<null | {
    requestId: number;
    sectionId: InspectorSectionId;
  }>(null);

  const registerSectionRef = useCallback((sectionId: InspectorSectionId, node: HTMLDivElement | null) => {
    if (node) {
      sectionRefs.current.set(sectionId, node);
    } else {
      sectionRefs.current.delete(sectionId);
    }
  }, []);

  useEffect(() => {
    if (revealInspectorSectionRequest === null || onRevealInspectorSectionRequestHandled === undefined) {
      return;
    }

    const { sectionId, requestId } = revealInspectorSectionRequest;

    if (sectionId === "poster-size" && selectedElementCount !== 0) {
      return;
    }

    if (sectionId === "layer-settings" || sectionId === "star-map-frame") {
      const { elementId } = revealInspectorSectionRequest;

      if (selectedElementCount !== 1 || selectedElementId !== elementId) {
        return;
      }
    }

    let aborted = false;
    let finished = false;
    let highlightTimer: number | undefined;

    const finish = () => {
      if (finished) {
        return;
      }

      finished = true;
      onRevealInspectorSectionRequestHandled();
    };

    const frameId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (aborted) {
          return;
        }

        const node = sectionRefs.current.get(sectionId);

        if (node) {
          node.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }

        highlightTimer = window.setTimeout(() => {
          if (aborted) {
            return;
          }

          setHighlightState({ sectionId, requestId });
          finish();
        }, 80);
      });
    });

    return () => {
      aborted = true;
      window.cancelAnimationFrame(frameId);

      if (highlightTimer !== undefined) {
        window.clearTimeout(highlightTimer);
      }
    };
  }, [onRevealInspectorSectionRequestHandled, revealInspectorSectionRequest, selectedElementCount, selectedElementId]);

  return { highlightState, registerSectionRef };
}
