import { useCallback } from "react";

import {
  DIVIDER_PATTERN_FIELD_LIMITS,
  DIVIDER_PATTERN_FIELDS_BY_TYPE,
  type DividerPattern,
  type DividerPatternField,
  type DividerType,
} from "@/shared/lib/divider-type";
import { SliderField } from "@/shared/ui";

const PATTERN_FIELD_LABEL_KEYS: Record<DividerPatternField, string> = {
  cornerRadius: "Corner roundness",
  dashLength: "Dash length",
  gap: "Gap between dashes",
  dotSize: "Dot size",
  lineWeight: "Line thickness",
  lineGap: "Gap between lines",
};

type DividerPatternFieldsProps = {
  dividerType: DividerType;
  pattern: DividerPattern;
  onPatternChange: (patch: Partial<DividerPattern>) => void;
  onBlur?: () => void;
};

type DividerPatternSliderProps = {
  field: DividerPatternField;
  label: string;
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

const DividerPatternSlider = ({ field, label, onBlur, onChange, value }: DividerPatternSliderProps) => {
  const limits = DIVIDER_PATTERN_FIELD_LIMITS[field];

  const handleValueChange = useCallback(
    (next: number[]) => {
      onChange(next[0] ?? value);
    },
    [onChange, value],
  );

  const handlePointerUp = useCallback(() => {
    onBlur?.();
  }, [onBlur]);

  return (
    <SliderField
      aria-label={label}
      label={label}
      max={limits.max}
      min={limits.min}
      onPointerUp={handlePointerUp}
      onValueChange={handleValueChange}
      step={1}
      value={[value]}
      valueLabel={`${value}%`}
    />
  );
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

const DividerPatternFieldRow = ({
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

export const DividerPatternFields = ({ dividerType, onBlur, onPatternChange, pattern }: DividerPatternFieldsProps) => {
  const fields = DIVIDER_PATTERN_FIELDS_BY_TYPE[dividerType];

  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {fields.map((field) => (
        <DividerPatternFieldRow
          dividerType={dividerType}
          field={field}
          key={field}
          onBlur={onBlur}
          onPatternChange={onPatternChange}
          pattern={pattern}
        />
      ))}
    </div>
  );
};
