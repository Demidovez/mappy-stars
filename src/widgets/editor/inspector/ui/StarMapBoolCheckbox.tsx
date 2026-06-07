import { useCallback, useId } from "react";

import { Checkbox, Label } from "@/shared/ui";

type StarMapBoolCheckboxProps = {
  label: string;
  checked: boolean | "indeterminate";
  onCheckedChange: (next: boolean) => void;
};

export function StarMapBoolCheckbox({ label, checked, onCheckedChange }: StarMapBoolCheckboxProps) {
  const inputId = useId();

  const handleCheckedChange = useCallback(
    (state: boolean | "indeterminate") => {
      if (state === "indeterminate") {
        return;
      }

      onCheckedChange(state === true);
    },
    [onCheckedChange],
  );

  return (
    <div className="flex items-center space-x-2">
      <Checkbox id={inputId} checked={checked} onCheckedChange={handleCheckedChange} />
      <Label
        htmlFor={inputId}
        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {label}
      </Label>
    </div>
  );
}
