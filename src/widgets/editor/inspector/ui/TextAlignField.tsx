"use client";

import { AlignCenterIcon, AlignJustifyIcon, AlignLeftIcon, AlignRightIcon } from "lucide-react";

import { TextAlignButton } from "./TextAlignButton";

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
