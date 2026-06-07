"use client";

import { Plus } from "lucide-react";
import { useCallback } from "react";

import { type ElementType } from "@/entities/project";
import { Button } from "@/shared/ui";

import { LAYER_TYPE_ICONS } from "../layer-type-icons";

export type AddElementLabelKey =
  | "addStarMap"
  | "addDate"
  | "addDivider"
  | "addText"
  | "addCoordinates"
  | "addCanvasFrame"
  | "addImage";

type AddElementButtonProps = {
  type: ElementType;
  labelKey: AddElementLabelKey;
  onAdd: (elementType: ElementType) => void;
  t: (key: string) => string;
};

export function AddElementButton({ type, labelKey, onAdd, t }: AddElementButtonProps) {
  const AddTypeIcon = LAYER_TYPE_ICONS[type];

  const handleClick = useCallback(() => {
    onAdd(type);
  }, [onAdd, type]);

  return (
    <li key={type}>
      <Button
        type="button"
        variant="outline"
        className="flex h-auto w-full items-center gap-3 px-4 py-3 font-medium"
        onClick={handleClick}
      >
        <AddTypeIcon className="size-5 shrink-0 text-primary" aria-hidden strokeWidth={2} />
        <span className="min-w-0 flex-1 text-left">{t(labelKey)}</span>
        <Plus className="size-5 shrink-0 text-primary" aria-hidden strokeWidth={2} />
      </Button>
    </li>
  );
}
