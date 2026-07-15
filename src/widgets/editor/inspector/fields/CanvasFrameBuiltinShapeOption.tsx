"use client";

import { type RefObject, useCallback } from "react";

import { type FrameShapeId } from "@/shared/lib/frame-shape/catalog";
import { cn } from "@/shared/lib/utils";

import { CanvasFrameBuiltinShapePreviewFrame } from "./CanvasFrameBuiltinShapePreviewFrame";

type CanvasFrameBuiltinShapeOptionProps = {
  builtinId: FrameShapeId;
  fileName: string;
  isSelected: boolean;
  label: string;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onSelect: (builtinId: FrameShapeId) => void;
};

export const CanvasFrameBuiltinShapeOption = ({
  builtinId,
  buttonRef,
  fileName,
  isSelected,
  label,
  onSelect,
}: CanvasFrameBuiltinShapeOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(builtinId);
  }, [builtinId, onSelect]);

  return (
    <button
      className={cn(
        "flex w-full flex-col gap-1.5 rounded-xl border bg-muted/20 p-1.5 text-left transition-colors",
        isSelected
          ? "border-2 border-[#00373e] dark:border-white"
          : "border-border hover:border-primary/40 hover:bg-[#edf1f1] dark:hover:bg-[#2e2e2e]",
      )}
      onClick={handleSelect}
      ref={buttonRef}
      type="button"
    >
      <CanvasFrameBuiltinShapePreviewFrame fallbackLabel={label} fileName={fileName} layout="card" />
      <span className="truncate px-0.5 text-xs text-foreground">{label}</span>
    </button>
  );
};
