import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

import type { ReactNode } from "react";

type SelectFieldOption = {
  label: string;
  value: string;
  creditAddon?: number;
  icon?: ReactNode;
};

type SelectFieldProps = {
  options: SelectFieldOption[];
  value: string;
  "aria-labelledby"?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

export const SelectField = ({
  value,
  onChange,
  options,
  onBlur,
  "aria-labelledby": ariaLabelledby,
}: SelectFieldProps) => {
  const dropdownId = useId();
  const { onOpenChange: onDropdownOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const selectedOption = options.find((option) => option.value === value);
  const selectedCreditAddon = selectedOption?.creditAddon;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onDropdownOpenChange(nextOpen);

      if (!nextOpen) {
        onBlur?.();
      }
    },
    [onBlur, onDropdownOpenChange],
  );

  return (
    <Select onOpenChange={handleOpenChange} onValueChange={onChange} open={open} value={value}>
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
