import { useCallback } from "react";

import { type DividerPattern, type DividerPatternField, type DividerType } from "@/shared/lib/divider-type";

import { DividerPatternSlider } from "./DividerPatternSlider";

const PATTERN_FIELD_LABEL_KEYS: Record<DividerPatternField, string> = {
  cornerRadius: "Corner roundness",
  dashLength: "Dash length",
  gap: "Gap between dashes",
  dotSize: "Dot size",
  lineWeight: "Line thickness",
  lineGap: "Gap between lines",
};

function patternFieldLabel(field: DividerPatternField, dividerType: DividerType) {
  if (field === "gap" && dividerType === "dotted") {
    return "Dot spacing";
  }

  return PATTERN_FIELD_LABEL_KEYS[field];
}

type DividerPatternFieldRowProps = {
  dividerType: DividerType;
  field: DividerPatternField;
  pattern: DividerPattern;
  onPatternChange: (patch: Partial<DividerPattern>) => void;
  onBlur?: () => void;
};

export const DividerPatternFieldRow = ({
  dividerType,
  field,
  onBlur,
  onPatternChange,
  pattern,
}: DividerPatternFieldRowProps) => {
  const handleChange = useCallback(
    (value: number) => {
      onPatternChange({ [field]: value });
    },
    [field, onPatternChange],
  );

  return (
    <DividerPatternSlider
      field={field}
      label={patternFieldLabel(field, dividerType)}
      onBlur={onBlur}
      onChange={handleChange}
      value={pattern[field]}
    />
  );
};
