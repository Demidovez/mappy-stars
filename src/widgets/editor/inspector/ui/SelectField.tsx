import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

type SelectFieldProps = {
  options: Array<{ label: string; value: string; creditAddon?: number }>;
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
  const selectedCreditAddon = options.find((option) => option.value === value)?.creditAddon;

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
        <SelectValue className="min-w-0 flex-1 truncate" />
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
