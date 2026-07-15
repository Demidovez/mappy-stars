"use client";

import { useCallback } from "react";

import { type PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";
import { cn } from "@/shared/lib/utils";

import { ObjectPositionIcon } from "./ObjectPositionIcon";

type ObjectPositionOptionProps = {
  label: string;
  position: PosterBackgroundObjectPosition;
  selected: boolean;
  onSelect: (position: PosterBackgroundObjectPosition) => void;
};

export const ObjectPositionOption = ({ position, selected, onSelect, label }: ObjectPositionOptionProps) => {
  const handleClick = useCallback(() => {
    onSelect(position);
  }, [onSelect, position]);

  return (
    <button
      aria-label={label}
      aria-pressed={selected}
      className={cn(
        "flex size-12 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-background p-0 text-foreground transition-colors hover:bg-[#00373e]/7 hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        selected ? "border-2 border-primary bg-accent text-accent-foreground" : "border border-input",
      )}
      onClick={handleClick}
      type="button"
    >
      <ObjectPositionIcon position={position} size="xl" />
    </button>
  );
};
