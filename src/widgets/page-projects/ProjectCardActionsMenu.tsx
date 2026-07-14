import { Copy, LayoutTemplate, PencilLine, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import {
  APP_DROPDOWN_ITEM_CLASS,
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  APP_DROPDOWN_PANEL_CLASS,
} from "@/widgets/header/app-dropdown-styles";

import type { ComponentType, ReactNode } from "react";

export const PROJECT_CARD_MENU_PANEL_CLASS = cn(APP_DROPDOWN_PANEL_CLASS, "flex min-w-[240px] flex-col gap-0.5 ring-0");

const PROJECT_CARD_MENU_ITEM_CLASS = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
);

const PROJECT_CARD_MENU_ITEM_DESTRUCTIVE_CLASS = cn(
  PROJECT_CARD_MENU_ITEM_CLASS,
  "text-destructive focus:bg-destructive/10 focus:text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive hover:bg-destructive/10 [&_svg]:text-destructive",
);

type MenuItemProps = {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  variant?: "default" | "destructive";
  onSelect?: (event: Event) => void;
};

type MenuSeparatorProps = {
  className?: string;
};

type ProjectCardActionsMenuProps = {
  deleteLabel: string;
  deleteSaving: boolean;
  duplicateLabel: string;
  duplicatingProjectId: null | string;
  MenuItem: ComponentType<MenuItemProps>;
  renameLabel: string;
  MenuSeparator?: ComponentType<MenuSeparatorProps>;
  showTemplateAction?: boolean;
  templateLabel?: string;
  onDelete: () => void;
  onDuplicate: () => void;
  onRename: () => void;
  onTemplate?: () => void;
};

export const ProjectCardActionsMenu = ({
  MenuItem,
  MenuSeparator,
  duplicateLabel,
  renameLabel,
  deleteLabel,
  duplicatingProjectId,
  deleteSaving,
  showTemplateAction = false,
  templateLabel = "Set as Template",
  onDuplicate,
  onRename,
  onDelete,
  onTemplate,
}: ProjectCardActionsMenuProps) => {
  const duplicateDisabled = duplicatingProjectId !== null || deleteSaving;

  return (
    <>
      <MenuItem className={PROJECT_CARD_MENU_ITEM_CLASS} disabled={duplicateDisabled} onSelect={onDuplicate}>
        <Copy aria-hidden className="size-4" />
        {duplicateLabel}
      </MenuItem>
      <MenuItem className={PROJECT_CARD_MENU_ITEM_CLASS} disabled={deleteSaving} onSelect={onRename}>
        <PencilLine aria-hidden className="size-4" />
        {renameLabel}
      </MenuItem>
      {showTemplateAction && onTemplate ? (
        <>
          {MenuSeparator ? <MenuSeparator className="my-1" /> : null}
          <MenuItem className={PROJECT_CARD_MENU_ITEM_CLASS} disabled={deleteSaving} onSelect={onTemplate}>
            <LayoutTemplate aria-hidden className="size-4" />
            {templateLabel}
          </MenuItem>
        </>
      ) : null}
      <MenuItem
        className={PROJECT_CARD_MENU_ITEM_DESTRUCTIVE_CLASS}
        disabled={duplicateDisabled}
        onSelect={onDelete}
        variant="destructive"
      >
        <Trash2 aria-hidden className="size-4" />
        {deleteLabel}
      </MenuItem>
    </>
  );
};
