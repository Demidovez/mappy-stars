import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

type SelectFieldProps = {
  options: Array<{ label: string; value: string; creditAddon?: number }>;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

export const SelectField = ({ value, onChange, options, onBlur }: SelectFieldProps) => {
  const dropdownId = useId();
  const { onOpenChange: onDropdownOpenChange, open } = useInspectorDropdownSession(dropdownId);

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
      <SelectTrigger className="w-full">
        <SelectValue />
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
