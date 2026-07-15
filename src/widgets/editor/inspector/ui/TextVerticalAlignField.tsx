"use client";

import {
  AlignVerticalJustifyCenterIcon,
  AlignVerticalJustifyEndIcon,
  AlignVerticalJustifyStartIcon,
} from "lucide-react";

import { TextVerticalAlignButton } from "./TextVerticalAlignButton";

import type { TextConfig } from "@/entities/project/types";
import type { LucideIcon } from "lucide-react";

type TextVerticalAlignValue = NonNullable<TextConfig["verticalAlign"]>;

const TEXT_VERTICAL_ALIGN_OPTIONS: ReadonlyArray<{
  icon: LucideIcon;
  label: string;
  value: TextVerticalAlignValue;
}> = [
  { value: "top", label: "Top", icon: AlignVerticalJustifyStartIcon },
  { value: "middle", label: "Middle", icon: AlignVerticalJustifyCenterIcon },
  { value: "bottom", label: "Bottom", icon: AlignVerticalJustifyEndIcon },
];

type TextVerticalAlignFieldProps = {
  value: null | TextVerticalAlignValue;
  "aria-labelledby"?: string;
  onChange: (verticalAlign: TextVerticalAlignValue) => void;
};

export const TextVerticalAlignField = ({
  value,
  onChange,
  "aria-labelledby": ariaLabelledby,
}: TextVerticalAlignFieldProps) => {
  const resolvedValue = value ?? "top";

  return (
    <div aria-labelledby={ariaLabelledby} className="flex overflow-hidden rounded-xl border border-input" role="group">
      {TEXT_VERTICAL_ALIGN_OPTIONS.map((option, index) => (
        <TextVerticalAlignButton
          icon={option.icon}
          index={index}
          key={option.value}
          label={option.label}
          onSelect={onChange}
          selected={resolvedValue === option.value}
          value={option.value}
        />
      ))}
    </div>
  );
};
