"use client";

import { Pipette } from "lucide-react";
import { type Color, ColorPicker } from "react-beautiful-color";

import { cn } from "../lib/utils";

import { ICON_BUTTON_HOVER_CLASS } from "./dropdown-item-interaction";

interface ColorPickerPopoverProps {
  color: Color;
  popoverRect: { left: number; top: number; width: number };
  popoverRef: React.RefObject<HTMLDivElement | null>;
  onChange: (next: Color) => void;
}

/** Floating saturation/hue/eyedropper panel rendered into a portal by the host. */
export const ColorPickerPopover = ({ color, onChange, popoverRect, popoverRef }: ColorPickerPopoverProps) => {
  return (
    <div
      aria-label="Choose color"
      className={cn("touch-none bg-transparent")}
      ref={popoverRef}
      role="dialog"
      style={{
        position: "fixed",
        top: popoverRect.top,
        left: popoverRect.left,
        width: popoverRect.width,
        zIndex: 200,
      }}
    >
      <ColorPicker
        className={cn(
          "relative flex h-auto min-h-0 w-full cursor-default flex-col gap-3 rounded-xl border border-border bg-popover shadow-none select-none",
        )}
        color={color}
        onChange={onChange}
      >
        <ColorPicker.Saturation className="h-36 w-full rounded-xl" />
        <div className="flex items-center gap-2 px-2 pb-2">
          <ColorPicker.EyeDropper
            className={cn(
              "size-9 shrink-0 rounded-xl border border-input bg-transparent shadow-xs text-foreground",
              ICON_BUTTON_HOVER_CLASS,
            )}
            title="Choose color"
          >
            <Pipette aria-hidden className="size-4" />
          </ColorPicker.EyeDropper>
          <div className="flex min-w-0 flex-1 items-center pl-3">
            <ColorPicker.Hue className="h-3 w-full rounded-full" />
          </div>
        </div>
      </ColorPicker>
    </div>
  );
};
