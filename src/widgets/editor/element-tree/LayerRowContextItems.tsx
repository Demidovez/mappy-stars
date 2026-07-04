"use client";

import { Copy, Eye, EyeOff, PencilLine, Trash2 } from "lucide-react";

import { ContextMenuItem } from "@/shared/ui";
import {
  APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS,
  APP_DROPDOWN_MENU_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

import { type LayerRowActions } from "./layer-row-types";

export const LayerRowContextItems = ({
  layerVisible,
  onDuplicate,
  onOpenRename,
  onRemove,
  onToggleVisibility,
}: LayerRowActions) => (
  <>
    <ContextMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onDuplicate}>
      <Copy aria-hidden className="size-4" />
      Duplicate
    </ContextMenuItem>
    <ContextMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onOpenRename}>
      <PencilLine aria-hidden className="size-4" />
      Rename
    </ContextMenuItem>
    <ContextMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onToggleVisibility}>
      {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
      {layerVisible ? "Hide" : "Show"}
    </ContextMenuItem>
    <ContextMenuItem className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS} onSelect={onRemove} variant="destructive">
      <Trash2 aria-hidden className="size-4" />
      Delete
    </ContextMenuItem>
  </>
);
