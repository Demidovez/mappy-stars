import { useCallback } from "react";

import {
  DIVIDER_PATTERN_FIELD_LIMITS,
  DIVIDER_PATTERN_FIELDS_BY_TYPE,
  type DividerPattern,
  type DividerPatternField,
  type DividerType,
} from "@/shared/lib/divider-type";
import { useLocale } from "@/shared/lib/i18n";
import { Slider } from "@/shared/ui";

import type { TranslationKey } from "@/shared/lib/i18n/dictionaries";

const PATTERN_FIELD_LABEL_KEYS: Record<DividerPatternField, TranslationKey> = {
  cornerRadius: "dividerCornerRadius",
  dashLength: "dividerDashLength",
  gap: "dividerDashGap",
  dotSize: "dividerDotSize",
  lineWeight: "dividerDoubleLineWeight",
  lineGap: "dividerDoubleLineGap",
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
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="tabular-nums">{value}%</span>
      </div>
      <Slider
        aria-label={label}
        max={limits.max}
        min={limits.min}
        onPointerUp={handlePointerUp}
        onValueChange={handleValueChange}
        step={1}
        value={[value]}
      />
    </div>
  );
};

function patternFieldLabel(field: DividerPatternField, dividerType: DividerType, t: (key: TranslationKey) => string) {
  if (field === "gap" && dividerType === "dotted") {
    return t("dividerDotSpacing");
  }

  return t(PATTERN_FIELD_LABEL_KEYS[field]);
}

type DividerPatternFieldRowProps = {
  dividerType: DividerType;
  field: DividerPatternField;
  pattern: DividerPattern;
  onPatternChange: (patch: Partial<DividerPattern>) => void;
  t: (key: TranslationKey) => string;
  onBlur?: () => void;
};

const DividerPatternFieldRow = ({
  dividerType,
  field,
  onBlur,
  onPatternChange,
  pattern,
  t,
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
      label={patternFieldLabel(field, dividerType, t)}
      onBlur={onBlur}
      onChange={handleChange}
      value={pattern[field]}
    />
  );
};

export const DividerPatternFields = ({ dividerType, onBlur, onPatternChange, pattern }: DividerPatternFieldsProps) => {
  const { t } = useLocale();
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
          t={t}
        />
      ))}
    </div>
  );
};
