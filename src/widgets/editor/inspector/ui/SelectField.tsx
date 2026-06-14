import { useCallback } from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

type SelectFieldProps = {
  options: Array<{ label: string; value: string }>;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

export const SelectField = ({ value, onChange, options, onBlur }: SelectFieldProps) => {
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onBlur?.();
      }
    },
    [onBlur],
  );

  return (
    <Select onOpenChange={handleOpenChange} onValueChange={onChange} value={value}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
