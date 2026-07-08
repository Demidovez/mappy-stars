import { type PointerEvent as ReactPointerEvent, useCallback } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { coerceDividerType } from "@/shared/lib/divider-type";
import { cn } from "@/shared/lib/utils";

import { renderElementPreview } from "./previews/renderElementPreview";
import { CANVAS_FRAME } from "./utils/constants";
import { posterOverflowMaskStyle } from "./utils/element-geometry";
import { layerElementCursorClass, layerOuterFramePlacementStyle } from "./utils/layer-style";
import { type DragState } from "./utils/types";

interface CanvasElementLayerProps {
  committedVisibleStackIndexById: Map<string, number>;
  dragState: DragState | null;
  effectiveScale: number;
  element: EditorElement;
  isAuthenticated: boolean;
  isSelected: boolean;
  layerOrderDragActiveId: null | string;
  layerOrderDragPreview: boolean;
  project: EditorProject;
  spaceHeld: boolean;
  stackIndex: number;
  guestToken?: null | string;
  onLayerPointerDown: (element: EditorElement, event: ReactPointerEvent<HTMLDivElement | SVGRectElement>) => void;
  onSelect: (elementId: null | string, additive?: boolean) => void;
}

export const CanvasElementLayer = ({
  element,
  stackIndex,
  effectiveScale,
  layerOrderDragPreview,
  layerOrderDragActiveId,
  committedVisibleStackIndexById,
  project,
  guestToken = null,
  isAuthenticated,
  dragState,
  spaceHeld,
  isSelected,
  onLayerPointerDown,
  onSelect,
}: CanvasElementLayerProps) => {
  const isLayerOrderHiddenGhost =
    layerOrderDragPreview && layerOrderDragActiveId === element.id && element.visible === false;

  const isCustomShapeDivider = element.type === "divider" && coerceDividerType(element.config.type) === "custom-shape";
  const allowOverflow = element.type === "star-map" || isCustomShapeDivider;
  const isNonInteractive = element.type === CANVAS_FRAME || isLayerOrderHiddenGhost;
  const elementCursorClass = layerElementCursorClass(dragState !== null, element, spaceHeld);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      onLayerPointerDown(element, event);
    },
    [element, onLayerPointerDown],
  );

  const handleClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.stopPropagation();

        const additive = event.metaKey || event.ctrlKey;

        onSelect(element.id, additive);
      }
    },
    [element.id, onSelect],
  );

  const handleCanvasFrameStrokePointerDown = useCallback(
    (event: ReactPointerEvent<SVGRectElement>) => {
      onLayerPointerDown(element, event);
    },
    [element, onLayerPointerDown],
  );

  return (
    <div
      className={cn(
        "absolute outline-none",
        layerOrderDragPreview && "transform-3d",
        !isSelected && "focus-visible:ring-2 focus-visible:ring-ring",
        element.type === CANVAS_FRAME && "pointer-events-none",
        isLayerOrderHiddenGhost && "pointer-events-none opacity-50",
        elementCursorClass,
      )}
      onClick={isNonInteractive ? undefined : handleClick}
      onKeyDown={isLayerOrderHiddenGhost ? undefined : handleKeyDown}
      onPointerDown={isNonInteractive ? undefined : handlePointerDown}
      role="button"
      style={layerOuterFramePlacementStyle(
        element,
        stackIndex,
        effectiveScale,
        layerOrderDragPreview,
        layerOrderDragActiveId,
        committedVisibleStackIndexById,
      )}
      tabIndex={isNonInteractive ? -1 : 0}
    >
      <div className="relative h-full w-full">
        <div
          className={cn(
            "h-full w-full transition-none",
            allowOverflow ? "overflow-visible" : "overflow-hidden",
            element.type === CANVAS_FRAME && "pointer-events-none",
          )}
          style={
            allowOverflow
              ? undefined
              : posterOverflowMaskStyle(
                  effectiveScale,
                  project.config.width,
                  project.config.height,
                  element.x,
                  element.y,
                  element.width,
                  element.height,
                )
          }
        >
          {renderElementPreview(
            element,
            project,
            isAuthenticated,
            effectiveScale,
            guestToken,
            element.type === CANVAS_FRAME ? handleCanvasFrameStrokePointerDown : undefined,
          )}
        </div>
      </div>
    </div>
  );
};
