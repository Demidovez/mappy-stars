"use client";

import { Copy, EllipsisVerticalIcon, Eye, EyeOff, PencilLine, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui";
import {
  APP_DROPDOWN_CONTENT_CLASS,
  APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS,
  APP_DROPDOWN_MENU_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

import {
  LAYER_ROW_TOOLBAR_BUTTON_BASE_CLASS,
  LAYER_ROW_TOOLBAR_BUTTON_DEFAULT_CLASS,
  LAYER_ROW_TOOLBAR_BUTTON_SELECTED_CLASS,
} from "./layer-row-toolbar-styles";
import { type LayerRowActions } from "./layer-row-types";

type LayerRowToolbarProps = LayerRowActions & {
  dropdownMenuOpen: boolean;
  isSelected: boolean;
  onDropdownMenuOpenChange: (open: boolean) => void;
  onPointerDownStop: (event: React.PointerEvent) => void;
  onVisibilityButtonClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

export const LayerRowToolbar = ({
  dropdownMenuOpen,
  isSelected,
  layerVisible,
  onDropdownMenuOpenChange,
  onDuplicate,
  onOpenRename,
  onPointerDownStop,
  onRemove,
  onToggleVisibility,
  onVisibilityButtonClick,
  t,
}: LayerRowToolbarProps) => (
  <div className="relative z-10 flex shrink-0 items-center gap-0 pr-1">
    <Button
      aria-label={layerVisible ? t("layerVisibilityHideAriaLabel") : t("layerVisibilityShowAriaLabel")}
      className={cn(
        LAYER_ROW_TOOLBAR_BUTTON_BASE_CLASS,
        isSelected ? LAYER_ROW_TOOLBAR_BUTTON_SELECTED_CLASS : LAYER_ROW_TOOLBAR_BUTTON_DEFAULT_CLASS,
      )}
      onClick={onVisibilityButtonClick}
      onPointerDown={onPointerDownStop}
      size="icon-xs"
      type="button"
      variant="ghost"
    >
      {layerVisible ? <Eye aria-hidden className="size-3.5" /> : <EyeOff aria-hidden className="size-3.5" />}
    </Button>
    <DropdownMenu onOpenChange={onDropdownMenuOpenChange} open={dropdownMenuOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("layerActionsMenuAriaLabel")}
          className={cn(
            LAYER_ROW_TOOLBAR_BUTTON_BASE_CLASS,
            isSelected ? LAYER_ROW_TOOLBAR_BUTTON_SELECTED_CLASS : LAYER_ROW_TOOLBAR_BUTTON_DEFAULT_CLASS,
          )}
          onPointerDown={onPointerDownStop}
          size="icon-xs"
          type="button"
          variant="ghost"
        >
          <EllipsisVerticalIcon aria-hidden className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={APP_DROPDOWN_CONTENT_CLASS} sideOffset={8}>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onDuplicate}>
          <Copy aria-hidden className="size-4" />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onOpenRename}>
          <PencilLine aria-hidden className="size-4" />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onToggleVisibility}>
          {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuItem
          className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS}
          onSelect={onRemove}
          variant="destructive"
        >
          <Trash2 aria-hidden className="size-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);
