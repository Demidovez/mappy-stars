"use client";

import { type RefObject, useCallback } from "react";

import { type DividerBuiltinShapeId } from "@/shared/lib/divider-shapes/catalog";
import { cn } from "@/shared/lib/utils";

import { DividerBuiltinShapePreviewFrame } from "./DividerBuiltinShapePreviewFrame";

type DividerBuiltinShapeOptionProps = {
  aspectRatio: number;
  builtinId: DividerBuiltinShapeId;
  fileName: string;
  isSelected: boolean;
  label: string;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onSelect: (builtinId: DividerBuiltinShapeId) => void;
};

export const DividerBuiltinShapeOption = ({
  aspectRatio,
  builtinId,
  buttonRef,
  fileName,
  isSelected,
  label,
  onSelect,
}: DividerBuiltinShapeOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(builtinId);
  }, [builtinId, onSelect]);

  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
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
      <DividerBuiltinShapePreviewFrame
        aspectRatio={aspectRatio}
        fallbackLabel={label}
        fileName={fileName}
        layout="card"
      />
      <span className="truncate px-0.5 text-xs text-foreground">{label}</span>
    </button>
  );
};
