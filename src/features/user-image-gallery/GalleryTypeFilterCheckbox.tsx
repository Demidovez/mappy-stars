import { useCallback } from "react";

import { Checkbox, Label } from "@/shared/ui";

type GalleryTypeFilterCheckboxProps = {
  checked: boolean;
  extension: string;
  groupId: string;
  onToggleType: (extension: string, enabled: boolean) => void;
};

export const GalleryTypeFilterCheckbox = ({
  checked,
  extension,
  groupId,
  onToggleType,
}: GalleryTypeFilterCheckboxProps) => {
  const inputId = `${groupId}-${extension}`;

  const handleCheckedChange = useCallback(
    (state: "indeterminate" | boolean) => {
      if (state === "indeterminate") {
        return;
      }

      onToggleType(extension, state === true);
    },
    [extension, onToggleType],
  );

  return (
    <div className="flex items-center gap-2">
      <Checkbox checked={checked} id={inputId} onCheckedChange={handleCheckedChange} />
      <Label className="cursor-pointer text-sm font-medium leading-none text-foreground" htmlFor={inputId}>
        {extension.toUpperCase()}
      </Label>
    </div>
  );
};
