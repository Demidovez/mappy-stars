import { Copy, FileText, PencilLine, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import {
  MARKETING_DROPDOWN_ITEM_CLASS,
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  MARKETING_DROPDOWN_PANEL_CLASS,
  MARKETING_DROPDOWN_SEPARATOR_CLASS,
} from "@/widgets/header/marketing-dropdown-styles";

import type { ComponentType, ReactNode } from "react";

export const PROJECT_CARD_MENU_PANEL_CLASS = cn(
  MARKETING_DROPDOWN_PANEL_CLASS,
  "flex min-w-[240px] flex-col gap-0.5 text-[#00373e] ring-0",
);

const PROJECT_CARD_MENU_ITEM_CLASS = cn(
  MARKETING_DROPDOWN_ITEM_CLASS,
  "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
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
  editDescriptionLabel: string;
  MenuItem: ComponentType<MenuItemProps>;
  MenuSeparator: ComponentType<MenuSeparatorProps>;
  renameLabel: string;
  onDelete: () => void;
  onDuplicate: () => void;
  onEditDescription: () => void;
  onRename: () => void;
};

export const ProjectCardActionsMenu = ({
  MenuItem,
  MenuSeparator,
  duplicateLabel,
  renameLabel,
  editDescriptionLabel,
  deleteLabel,
  duplicatingProjectId,
  deleteSaving,
  onDuplicate,
  onRename,
  onEditDescription,
  onDelete,
}: ProjectCardActionsMenuProps) => {
  const duplicateDisabled = duplicatingProjectId !== null || deleteSaving;

  return (
    <>
      <MenuItem className={PROJECT_CARD_MENU_ITEM_CLASS} disabled={duplicateDisabled} onSelect={onDuplicate}>
        <Copy aria-hidden className="size-4" />
        {duplicateLabel}
      </MenuItem>
      <MenuSeparator className={MARKETING_DROPDOWN_SEPARATOR_CLASS} />
      <MenuItem className={PROJECT_CARD_MENU_ITEM_CLASS} disabled={deleteSaving} onSelect={onRename}>
        <PencilLine aria-hidden className="size-4" />
        {renameLabel}
      </MenuItem>
      <MenuItem className={PROJECT_CARD_MENU_ITEM_CLASS} disabled={deleteSaving} onSelect={onEditDescription}>
        <FileText aria-hidden className="size-4" />
        {editDescriptionLabel}
      </MenuItem>
      <MenuSeparator className={MARKETING_DROPDOWN_SEPARATOR_CLASS} />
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
