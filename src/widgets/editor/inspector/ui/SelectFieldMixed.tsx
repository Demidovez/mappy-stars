import { useCallback, useId } from "react";

import { MenuItemCreditAddon, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

import type { ReactNode } from "react";

const INSPECTOR_SELECT_MIXED = "__inspector_select_mixed__";

type SelectFieldMixedOption = {
  label: string;
  value: string;
  creditAddon?: number;
  description?: string;
  icon?: ReactNode;
};

type SelectFieldMixedProps = {
  mixedLabel: string;
  options: readonly SelectFieldMixedOption[];
  value: null | string;
  "aria-labelledby"?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export const SelectFieldMixed = ({
  disabled = false,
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
  const hasDescription = selectedOption?.description !== undefined;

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
    <Select
      disabled={disabled}
      onOpenChange={onOpenChange}
      onValueChange={handleValueChange}
      open={open}
      value={selectValue}
    >
      <SelectTrigger
        aria-labelledby={ariaLabelledby}
        className={hasDescription ? "w-full h-auto! py-1.5!" : "w-full"}
        disabled={disabled}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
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
            <SelectValue className="min-w-0 flex-1 truncate" />
          )}
        </span>
        {selectedCreditAddon ? (
          <span className="ml-auto flex shrink-0 items-center">
            <MenuItemCreditAddon amount={selectedCreditAddon} />
          </span>
        ) : null}
      </SelectTrigger>
      <SelectContent
        className={
          options.some((option) => option.description)
            ? "w-(--radix-select-trigger-width) max-w-(--radix-select-trigger-width)"
            : undefined
        }
        position={options.some((option) => option.description) ? "popper" : undefined}
      >
        {value === null ? <SelectItem value={INSPECTOR_SELECT_MIXED}>{mixedLabel}</SelectItem> : null}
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
