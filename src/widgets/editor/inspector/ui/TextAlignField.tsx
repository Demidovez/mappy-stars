"use client";

import { AlignCenterIcon, AlignJustifyIcon, AlignLeftIcon, AlignRightIcon } from "lucide-react";
import { useCallback } from "react";

import { cn } from "@/shared/lib/utils";

import type { TextConfig } from "@/entities/project/types";
import type { LucideIcon } from "lucide-react";

type TextAlignValue = TextConfig["align"];

const TEXT_ALIGN_OPTIONS: ReadonlyArray<{ icon: LucideIcon; label: string; value: TextAlignValue }> = [
  { value: "left", label: "Left", icon: AlignLeftIcon },
  { value: "center", label: "Center", icon: AlignCenterIcon },
  { value: "right", label: "Right", icon: AlignRightIcon },
  { value: "justify", label: "Justify", icon: AlignJustifyIcon },
];

type TextAlignFieldProps = {
  value: null | TextAlignValue;
  "aria-labelledby"?: string;
  onChange: (align: TextAlignValue) => void;
};

type TextAlignButtonProps = {
  icon: LucideIcon;
  index: number;
  label: string;
  selected: boolean;
  value: TextAlignValue;
  onSelect: (value: TextAlignValue) => void;
};

const ALIGN_TRANSITION_CLASS = "transition-colors duration-150 ease-out";

const TextAlignButton = ({ icon: Icon, index, label, onSelect, selected, value }: TextAlignButtonProps) => {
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

export const TextAlignField = ({ value, onChange, "aria-labelledby": ariaLabelledby }: TextAlignFieldProps) => {
  return (
    <div aria-labelledby={ariaLabelledby} className="flex overflow-hidden rounded-xl border border-input" role="group">
      {TEXT_ALIGN_OPTIONS.map((option, index) => (
        <TextAlignButton
          icon={option.icon}
          index={index}
          key={option.value}
          label={option.label}
          onSelect={onChange}
          selected={value === option.value}
          value={option.value}
        />
      ))}
    </div>
  );
};
