import { type PointerEvent as ReactPointerEvent } from "react";

import { type EditorElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";

import { resizeHandleLabelKey } from "./utils/layer-style";

type SelectionResizeHandleProps = {
  elementType: EditorElement["type"];
  selectionChromeLight: boolean;
  touchFriendlyResize: boolean;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
};

export const SelectionResizeHandle = ({
  elementType,
  selectionChromeLight,
  touchFriendlyResize,
  onPointerDown,
}: SelectionResizeHandleProps) => {
  const borderClass = selectionChromeLight ? "border-neutral-900" : "border-[#2198ed]";

  return (
    <button
      aria-label={resizeHandleLabelKey(elementType)}
      className={cn(
        "pointer-events-auto absolute bottom-0 right-0 z-2 translate-x-1/2 translate-y-1/2 touch-none cursor-nwse-resize",
        touchFriendlyResize
          ? "flex size-11 items-center justify-center bg-transparent"
          : cn("size-2.5 rounded-full border-2 bg-white shadow-sm", borderClass),
      )}
      onPointerDown={onPointerDown}
      title={resizeHandleLabelKey(elementType)}
      type="button"
    >
      {touchFriendlyResize ? (
        <span aria-hidden className={cn("size-2.5 rounded-full border-2 bg-white shadow-sm", borderClass)} />
      ) : null}
    </button>
  );
};
