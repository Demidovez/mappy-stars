"use client";

import { useCallback } from "react";

import { cn } from "@/shared/lib/utils";

import type { TextConfig } from "@/entities/project/types";
import type { LucideIcon } from "lucide-react";

type TextVerticalAlignValue = NonNullable<TextConfig["verticalAlign"]>;

const ALIGN_TRANSITION_CLASS = "transition-colors duration-150 ease-out";

type TextVerticalAlignButtonProps = {
  icon: LucideIcon;
  index: number;
  label: string;
  selected: boolean;
  value: TextVerticalAlignValue;
  onSelect: (value: TextVerticalAlignValue) => void;
};

export const TextVerticalAlignButton = ({
  icon: Icon,
  index,
  label,
  onSelect,
  selected,
  value,
}: TextVerticalAlignButtonProps) => {
  const handleClick = useCallback(() => {
    onSelect(value);
  }, [onSelect, value]);

  return (
    <button
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        "relative flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center bg-transparent p-0 text-foreground focus-visible:z-20 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 focus-visible:outline-none",
        ALIGN_TRANSITION_CLASS,
        index > 0 && "border-l border-input",
        !selected && "hover:bg-[#00373e]/7 dark:hover:bg-foreground/10",
        selected && "z-10 bg-[#0a4f58] text-white dark:bg-white dark:text-[#00373e]",
      )}
      onClick={handleClick}
      type="button"
    >
      <Icon aria-hidden className="relative z-10 size-4" />
    </button>
  );
};
