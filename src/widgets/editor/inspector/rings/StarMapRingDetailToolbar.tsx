"use client";

import { ArrowLeftIcon, MoreVerticalIcon } from "lucide-react";

import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui";

import { INSPECTOR_SELECTION_BACK_BUTTON_CLASS } from "../inspector-panel-header-styles";

import type { StarMapRingFrame } from "@/entities/project";

type StarMapRingDetailToolbarProps = {
  frame: StarMapRingFrame;
  onBack: () => void;
  onDuplicate: () => void;
  onOpenRename: () => void;
  onRemove: () => void;
};

export const StarMapRingDetailToolbar = ({
  frame,
  onBack,
  onOpenRename,
  onDuplicate,
  onRemove,
}: StarMapRingDetailToolbarProps) => {
  return (
    <>
      <Button
        aria-label="Back"
        className={INSPECTOR_SELECTION_BACK_BUTTON_CLASS}
        onClick={onBack}
        size="icon"
        type="button"
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
      </Button>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{frame.name}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button aria-label="Ring actions" className="size-8 shrink-0" size="icon" type="button" variant="ghost">
            <MoreVerticalIcon aria-hidden className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onOpenRename}>Rename</DropdownMenuItem>
          <DropdownMenuItem onSelect={onDuplicate}>Duplicate</DropdownMenuItem>
          <DropdownMenuItem onSelect={onRemove} variant="destructive">
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
