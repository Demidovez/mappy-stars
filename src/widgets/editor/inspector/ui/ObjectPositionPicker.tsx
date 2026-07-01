"use client";

import { ChevronDownIcon } from "lucide-react";
import { useCallback, useId } from "react";

import { useLocale } from "@/shared/lib/i18n";
import {
  POSTER_BACKGROUND_OBJECT_POSITION_GRID,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import { cn } from "@/shared/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/shared/ui";

import { posterBackgroundPositionTranslationKey } from "../utils/poster-labels";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";
import { ObjectPositionIcon } from "./ObjectPositionIcon";

const TRIGGER_CLASS =
  "flex h-9 w-full items-center justify-between gap-1.5 rounded-xl border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50";

type ObjectPositionPickerProps = {
  value: PosterBackgroundObjectPosition;
  disabled?: boolean;
  triggerLabel?: string;
  onValueChange: (value: PosterBackgroundObjectPosition) => void;
};

type ObjectPositionOptionProps = {
  label: string;
  position: PosterBackgroundObjectPosition;
  selected: boolean;
  onSelect: (position: PosterBackgroundObjectPosition) => void;
};

const ObjectPositionOption = ({ position, selected, onSelect, label }: ObjectPositionOptionProps) => {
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

export const ObjectPositionPicker = ({
  value,
  onValueChange,
  disabled = false,
  triggerLabel,
}: ObjectPositionPickerProps) => {
  const { t } = useLocale();
  const dropdownId = useId();
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);

  const handleSelect = useCallback(
    (position: PosterBackgroundObjectPosition) => {
      onValueChange(position);
      onOpenChange(false);
    },
    [onOpenChange, onValueChange],
  );

  const label = triggerLabel ?? t(posterBackgroundPositionTranslationKey(value));

  return (
    <DropdownMenu onOpenChange={onOpenChange} open={open}>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button className={TRIGGER_CLASS} disabled={disabled} type="button">
          <span className="flex min-w-0 items-center gap-2">
            <ObjectPositionIcon position={value} />
            <span className="truncate">{label}</span>
          </span>
          <ChevronDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-0 overflow-hidden rounded-xl p-[5px]" sideOffset={4}>
        <div className="grid grid-cols-3 gap-[5px]">
          {POSTER_BACKGROUND_OBJECT_POSITION_GRID.flat().map((position) => (
            <ObjectPositionOption
              key={position}
              label={t(posterBackgroundPositionTranslationKey(position))}
              onSelect={handleSelect}
              position={position}
              selected={value === position}
            />
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
