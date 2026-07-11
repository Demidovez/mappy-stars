import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

import type { ReactNode } from "react";

type SelectFieldOption = {
  label: string;
  value: string;
  creditAddon?: number;
  description?: string;
  icon?: ReactNode;
};

type SelectFieldProps = {
  options: readonly SelectFieldOption[];
  value: string;
  "aria-labelledby"?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

export const SelectField = ({
  disabled = false,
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
  const hasDescription = selectedOption?.description !== undefined;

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
    <Select disabled={disabled} onOpenChange={handleOpenChange} onValueChange={onChange} open={open} value={value}>
      <SelectTrigger
        aria-labelledby={ariaLabelledby}
        className={hasDescription ? "w-full justify-start text-left h-auto! py-1.5!" : "w-full justify-start text-left"}
        disabled={disabled}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {selectedOption?.icon}
          {selectedOption?.description ? (
            <>
              <span className="flex min-w-0 flex-1 flex-col text-left">
                <span className="truncate">{selectedOption.label}</span>
                <span className="truncate text-xs opacity-80">{selectedOption.description}</span>
              </span>
              <span className="hidden">
                <SelectValue />
              </span>
            </>
          ) : (
            <>
              <span className="min-w-0 flex-1 truncate" title={selectedOption?.label}>
                {selectedOption?.label}
              </span>
              <span className="hidden">
                <SelectValue />
              </span>
            </>
          )}
        </span>
        {selectedCreditAddon ? (
          <span className="ml-auto flex shrink-0 items-center">
            <MenuItemCreditAddon amount={selectedCreditAddon} />
          </span>
        ) : null}
      </SelectTrigger>
      <SelectContent
        className="w-(--radix-select-trigger-width) max-w-(--radix-select-trigger-width)"
        position="popper"
      >
        {options.map((option) => (
          <SelectItem
            addon={option.creditAddon ? <MenuItemCreditAddon amount={option.creditAddon} /> : undefined}
            icon={option.icon}
            key={option.value}
            textTitle={option.label}
            value={option.value}
          >
            {option.description ? (
              <span className="flex min-w-0 flex-col overflow-hidden">
                <span className="overflow-hidden text-ellipsis whitespace-nowrap" title={option.label}>
                  {option.label}
                </span>
                <span
                  className="overflow-hidden text-ellipsis whitespace-nowrap text-xs opacity-80"
                  title={option.description}
                >
                  {option.description}
                </span>
              </span>
            ) : (
              option.label
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
