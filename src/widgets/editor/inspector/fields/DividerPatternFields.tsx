import { DIVIDER_PATTERN_FIELDS_BY_TYPE, type DividerPattern, type DividerType } from "@/shared/lib/divider-type";

import { DividerPatternFieldRow } from "./DividerPatternFieldRow";

type DividerPatternFieldsProps = {
  dividerType: DividerType;
  pattern: DividerPattern;
  onPatternChange: (patch: Partial<DividerPattern>) => void;
  onBlur?: () => void;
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
