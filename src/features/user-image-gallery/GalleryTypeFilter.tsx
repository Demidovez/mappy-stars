import { useCallback, useId } from "react";

import { Checkbox, Label } from "@/shared/ui";

type GalleryTypeFilterProps = {
  ariaLabel: string;
  enabledTypes: ReadonlySet<string>;
  types: string[];
  onToggleType: (extension: string, enabled: boolean) => void;
};

export const GalleryTypeFilter = ({ ariaLabel, enabledTypes, onToggleType, types }: GalleryTypeFilterProps) => {
  const groupId = useId();

  if (types.length === 0) {
    return null;
  }

  return (
    <div aria-label={ariaLabel} className="flex flex-wrap items-center gap-x-4 gap-y-2" role="group">
      {types.map((extension) => (
        <GalleryTypeFilterCheckbox
          checked={enabledTypes.has(extension)}
          extension={extension}
          groupId={groupId}
          key={extension}
          onToggleType={onToggleType}
        />
      ))}
    </div>
  );
};

type GalleryTypeFilterCheckboxProps = {
  checked: boolean;
  extension: string;
  groupId: string;
  onToggleType: (extension: string, enabled: boolean) => void;
};

const GalleryTypeFilterCheckbox = ({ checked, extension, groupId, onToggleType }: GalleryTypeFilterCheckboxProps) => {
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
