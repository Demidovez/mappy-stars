"use client";

import { useCallback } from "react";

import { type ElementType } from "@/entities/project";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";

import { LAYER_TYPE_ICONS } from "../constants";

export type AddElementLabelKey =
  | "addCanvasFrame"
  | "addCoordinates"
  | "addDate"
  | "addDivider"
  | "addImage"
  | "addStarMap"
  | "addText";

export type AddElementDescriptionKey =
  | "addCanvasFrameDesc"
  | "addCoordinatesDesc"
  | "addDateDesc"
  | "addDividerDesc"
  | "addImageDesc"
  | "addStarMapDesc"
  | "addTextDesc";

type AddElementButtonProps = {
  descriptionKey: AddElementDescriptionKey;
  labelKey: AddElementLabelKey;
  type: ElementType;
  onAdd: (elementType: ElementType) => void;
  t: (key: string) => string;
};

export const AddElementButton = ({ type, labelKey, descriptionKey, onAdd, t }: AddElementButtonProps) => {
  const AddTypeIcon = LAYER_TYPE_ICONS[type];

  const handleClick = useCallback(() => {
    onAdd(type);
  }, [onAdd, type]);

  return (
    <li>
      <div className={cn("rounded-2xl bg-[#f9e6d0] px-4 py-3 dark:bg-[#f9e6d0]")}>
        <div className="flex items-start gap-3">
          <AddTypeIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={2} />
          <div className="min-w-0 flex-1 text-left">
            <span className="block text-sm font-medium leading-tight text-foreground">{t(labelKey)}</span>
            <span className="mt-0.5 block text-pretty text-xs leading-snug text-muted-foreground">
              {t(descriptionKey)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <Button className="h-8 rounded-full px-4 text-xs font-semibold" onClick={handleClick} type="button">
            {t("editorTabAdd")}
          </Button>
        </div>
      </div>
    </li>
  );
};
