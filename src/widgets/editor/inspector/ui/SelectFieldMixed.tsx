import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

const INSPECTOR_SELECT_MIXED = "__inspector_select_mixed__";

type SelectFieldMixedProps = {
  mixedLabel: string;
  options: Array<{ label: string; value: string; creditAddon?: number }>;
  value: null | string;
  onChange: (value: string) => void;
};

export const SelectFieldMixed = ({ value, mixedLabel, onChange, options }: SelectFieldMixedProps) => {
  const dropdownId = useId();
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectValue = value ?? INSPECTOR_SELECT_MIXED;

  const handleValueChange = useCallback(
    (next: string) => {
      if (next === INSPECTOR_SELECT_MIXED) {
        return;
      }

      onChange(next);
    },
    [onChange],
  );

  return (
    <Select onOpenChange={onOpenChange} onValueChange={handleValueChange} open={open} value={selectValue}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {value === null ? <SelectItem value={INSPECTOR_SELECT_MIXED}>{mixedLabel}</SelectItem> : null}
        {options.map((option) => (
          <SelectItem
            addon={option.creditAddon ? <MenuItemCreditAddon amount={option.creditAddon} /> : undefined}
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
