import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

import type { ReactNode } from "react";

const INSPECTOR_SELECT_MIXED = "__inspector_select_mixed__";

type SelectFieldMixedOption = {
  label: string;
  value: string;
  creditAddon?: number;
  icon?: ReactNode;
};

type SelectFieldMixedProps = {
  mixedLabel: string;
  options: SelectFieldMixedOption[];
  value: null | string;
  "aria-labelledby"?: string;
  onChange: (value: string) => void;
};

export const SelectFieldMixed = ({
  value,
  mixedLabel,
  onChange,
  options,
  "aria-labelledby": ariaLabelledby,
}: SelectFieldMixedProps) => {
  const dropdownId = useId();
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectValue = value ?? INSPECTOR_SELECT_MIXED;
  const selectedOption = value ? options.find((option) => option.value === value) : undefined;
  const selectedCreditAddon = selectedOption?.creditAddon;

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
      <SelectTrigger aria-labelledby={ariaLabelledby} className="w-full">
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedOption?.icon}
          <SelectValue className="min-w-0 flex-1 truncate" />
        </span>
        {selectedCreditAddon ? (
          <span className="ml-auto flex shrink-0 items-center">
            <MenuItemCreditAddon amount={selectedCreditAddon} />
          </span>
        ) : null}
      </SelectTrigger>
      <SelectContent>
        {value === null ? <SelectItem value={INSPECTOR_SELECT_MIXED}>{mixedLabel}</SelectItem> : null}
        {options.map((option) => (
          <SelectItem
            addon={option.creditAddon ? <MenuItemCreditAddon amount={option.creditAddon} /> : undefined}
            icon={option.icon}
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
