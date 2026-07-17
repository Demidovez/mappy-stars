"use client";

import { type RefObject, useCallback } from "react";

import { type StarMapCustomFrameId } from "@/shared/lib/star-map-frame/catalog";
import { cn } from "@/shared/lib/utils";

import { StarMapCustomFramePreviewThumb } from "./StarMapCustomFramePreviewThumb";

type StarMapCustomFrameOptionProps = {
  builtinId: StarMapCustomFrameId;
  fileName: string;
  isSelected: boolean;
  label: string;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onSelect: (builtinId: StarMapCustomFrameId) => void;
};

export const StarMapCustomFrameOption = ({
  builtinId,
  buttonRef,
  fileName,
  isSelected,
  label,
  onSelect,
}: StarMapCustomFrameOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(builtinId);
  }, [builtinId, onSelect]);

  return (
    <button
      className={cn(
        "flex w-full flex-row items-center gap-2 rounded-xl border bg-muted/20 p-1.5 text-left transition-colors",
        isSelected
          ? "border-2 border-[#00373e] dark:border-white"
          : "border-border hover:border-primary/40 hover:bg-[#edf1f1] dark:hover:bg-[#2e2e2e]",
      )}
      onClick={handleSelect}
      ref={buttonRef}
      type="button"
    >
      <StarMapCustomFramePreviewThumb fallbackLabel={label} fileName={fileName} />
      <span className="min-w-0 flex-1 truncate text-xs text-foreground">{label}</span>
    </button>
  );
};
