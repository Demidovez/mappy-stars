import { type PointerEvent as ReactPointerEvent, useCallback } from "react";

import {
  type CoordinatesElement,
  type DateElement,
  type DividerElement,
  type EditorElement,
  type ImageElement,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import { cn } from "@/shared/lib/utils";

import { SelectionResizeHandle } from "./SelectionResizeHandle";
import { RESIZE_HANDLE_ELEMENT_TYPES } from "./utils/constants";
import { layerOuterFramePlacementStyle, selectionChromePadForElement } from "./utils/layer-style";

interface CanvasSelectionChromeProps {
  committedVisibleStackIndexById: Map<string, number>;
  effectiveScale: number;
  element: EditorElement;
  layerOrderDragActiveId: null | string;
  layerOrderDragPreview: boolean;
  selectedElementIdsLength: number;
  selectionChromeLight: boolean;
  stackIndex: number;
  touchFriendlyResize?: boolean;
  onDividerResizeHandlePointerDown: (element: DividerElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onImageResizeHandlePointerDown: (element: ImageElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onStarMapResizeHandlePointerDown: (element: StarMapElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onTextResizeHandlePointerDown: (
    element: CoordinatesElement | DateElement | TextElement,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => void;
}

export const CanvasSelectionChrome = ({
  element,
  stackIndex,
  effectiveScale,
  layerOrderDragPreview,
  layerOrderDragActiveId,
  committedVisibleStackIndexById,
  selectionChromeLight,
  selectedElementIdsLength,
  touchFriendlyResize = false,
  onStarMapResizeHandlePointerDown,
  onImageResizeHandlePointerDown,
  onDividerResizeHandlePointerDown,
  onTextResizeHandlePointerDown,
}: CanvasSelectionChromeProps) => {
  const selectionChromePad = selectionChromePadForElement(element);

  const showResizeHandle =
    RESIZE_HANDLE_ELEMENT_TYPES.has(element.type) && selectedElementIdsLength === 1 && !element.locked;

  const handleResizeHandlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (element.type === "star-map") {
        onStarMapResizeHandlePointerDown(element, event);
      } else if (element.type === "image") {
        onImageResizeHandlePointerDown(element, event);
      } else if (element.type === "text" || element.type === "date" || element.type === "coordinates") {
        onTextResizeHandlePointerDown(element, event);
      } else {
        onDividerResizeHandlePointerDown(element as DividerElement, event);
      }
    },
    [
      element,
      onStarMapResizeHandlePointerDown,
      onImageResizeHandlePointerDown,
      onDividerResizeHandlePointerDown,
      onTextResizeHandlePointerDown,
    ],
  );

  return (
    <div
      className={cn("absolute outline-none", layerOrderDragPreview && "transform-3d")}
      style={layerOuterFramePlacementStyle(
        element,
        stackIndex,
        effectiveScale,
        layerOrderDragPreview,
        layerOrderDragActiveId,
        committedVisibleStackIndexById,
      )}
    >
      <span
        className={cn(
          "absolute z-10 max-w-48 translate-y-px truncate rounded-t-[3px] px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight shadow-sm",
          selectionChromeLight ? "bg-white text-neutral-900" : "bg-[#2198ed] text-white",
        )}
        style={{
          left: `${-selectionChromePad.padX * effectiveScale}px`,
          bottom: `calc(100% + ${selectionChromePad.padY * effectiveScale}px)`,
        }}
        title={element.name}
      >
        {element.name}
      </span>
      <div className="relative h-full w-full">
        <div
          className={cn(
            "pointer-events-none absolute z-1 border-2 border-solid",
            selectionChromeLight ? "border-white" : "border-[#2198ed]",
          )}
          style={
            selectionChromePad.padX > 0 || selectionChromePad.padY > 0
              ? {
                  left: `${-selectionChromePad.padX * effectiveScale}px`,
                  top: `${-selectionChromePad.padY * effectiveScale}px`,
                  width: `calc(100% + ${2 * selectionChromePad.padX * effectiveScale}px)`,
                  height: `calc(100% + ${2 * selectionChromePad.padY * effectiveScale}px)`,
                }
              : { inset: 0 }
          }
        >
          {showResizeHandle ? (
            <SelectionResizeHandle
              elementType={element.type}
              onPointerDown={handleResizeHandlePointerDown}
              selectionChromeLight={selectionChromeLight}
              touchFriendlyResize={touchFriendlyResize}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
