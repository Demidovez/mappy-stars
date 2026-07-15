import { useId } from "react";

import { GalleryTypeFilterCheckbox } from "./GalleryTypeFilterCheckbox";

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
