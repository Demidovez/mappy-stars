import { type PointerEvent as ReactPointerEvent, useCallback } from "react";

import { type DividerElement, type EditorElement, type ImageElement, type StarMapElement } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n/use-locale";
import { cn } from "@/shared/lib/utils";

import { RESIZE_HANDLE_ELEMENT_TYPES } from "./utils/constants";
import { layerOuterFramePlacementStyle, resizeHandleLabelKey, selectionChromePadForElement } from "./utils/layer-style";

interface CanvasSelectionChromeProps {
  committedVisibleStackIndexById: Map<string, number>;
  element: EditorElement;
  layerOrderDragActiveId: null | string;
  layerOrderDragPreview: boolean;
  selectedElementIdsLength: number;
  selectionChromeLight: boolean;
  stackIndex: number;
  zoom: number;
  onDividerResizeHandlePointerDown: (element: DividerElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onImageResizeHandlePointerDown: (element: ImageElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onStarMapResizeHandlePointerDown: (element: StarMapElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
}

export const CanvasSelectionChrome = ({
  element,
  stackIndex,
  zoom,
  layerOrderDragPreview,
  layerOrderDragActiveId,
  committedVisibleStackIndexById,
  selectionChromeLight,
  selectedElementIdsLength,
  onStarMapResizeHandlePointerDown,
  onImageResizeHandlePointerDown,
  onDividerResizeHandlePointerDown,
}: CanvasSelectionChromeProps) => {
  const { t } = useLocale();
  const selectionChromePad = selectionChromePadForElement(element);

  const showResizeHandle =
    RESIZE_HANDLE_ELEMENT_TYPES.has(element.type) && selectedElementIdsLength === 1 && !element.locked;

  const handleResizeHandlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (element.type === "star-map") {
        onStarMapResizeHandlePointerDown(element, event);
      } else if (element.type === "image") {
        onImageResizeHandlePointerDown(element, event);
      } else {
        onDividerResizeHandlePointerDown(element as DividerElement, event);
      }
    },
    [element, onStarMapResizeHandlePointerDown, onImageResizeHandlePointerDown, onDividerResizeHandlePointerDown],
  );

  return (
    <div
      className={cn("absolute outline-none", layerOrderDragPreview && "transform-3d")}
      style={layerOuterFramePlacementStyle(
        element,
        stackIndex,
        zoom,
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
          left: `${-selectionChromePad.padX * zoom}px`,
          bottom: `calc(100% + ${selectionChromePad.padY * zoom}px)`,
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
                  left: `${-selectionChromePad.padX * zoom}px`,
                  top: `${-selectionChromePad.padY * zoom}px`,
                  width: `calc(100% + ${2 * selectionChromePad.padX * zoom}px)`,
                  height: `calc(100% + ${2 * selectionChromePad.padY * zoom}px)`,
                }
              : { inset: 0 }
          }
        >
          {showResizeHandle ? (
            <button
              aria-label={t(resizeHandleLabelKey(element.type))}
              className={cn(
                "pointer-events-auto absolute bottom-0 right-0 z-2 size-2.5 translate-x-1/2 translate-y-1/2 rounded-full border-2 bg-white shadow-sm touch-none cursor-nwse-resize",
                selectionChromeLight ? "border-neutral-900" : "border-[#2198ed]",
              )}
              onPointerDown={handleResizeHandlePointerDown}
              title={t(resizeHandleLabelKey(element.type))}
              type="button"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
