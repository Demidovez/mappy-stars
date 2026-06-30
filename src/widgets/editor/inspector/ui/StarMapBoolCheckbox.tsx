import { useCallback, useId } from "react";

import { Checkbox, Label } from "@/shared/ui";

type StarMapBoolCheckboxProps = {
  checked: "indeterminate" | boolean;
  label: string;
  onCheckedChange: (next: boolean) => void;
};

export const StarMapBoolCheckbox = ({ label, checked, onCheckedChange }: StarMapBoolCheckboxProps) => {
  const inputId = useId();

  const handleCheckedChange = useCallback(
    (state: "indeterminate" | boolean) => {
      if (state === "indeterminate") {
        return;
      }

      onCheckedChange(state === true);
    },
    [onCheckedChange],
  );

  return (
    <div className="flex items-center space-x-2">
      <Checkbox checked={checked} id={inputId} onCheckedChange={handleCheckedChange} />
      <Label
        className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        htmlFor={inputId}
      >
        {label}
      </Label>
    </div>
  );
};
