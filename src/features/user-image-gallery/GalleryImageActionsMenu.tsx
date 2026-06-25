import { Download, PencilLine, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { APP_DROPDOWN_ITEM_CLASS, APP_DROPDOWN_ITEM_INTERACTION_CLASS } from "@/widgets/header/app-dropdown-styles";

import type { ComponentType, ReactNode } from "react";

const GALLERY_MENU_ITEM_CLASS = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
);

const GALLERY_MENU_ITEM_DESTRUCTIVE_CLASS = cn(
  GALLERY_MENU_ITEM_CLASS,
  "text-destructive focus:bg-destructive/10 focus:text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive hover:bg-destructive/10 [&_svg]:text-destructive",
);

type MenuItemProps = {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  variant?: "default" | "destructive";
  onSelect?: (event: Event) => void;
};

type GalleryImageActionsMenuProps = {
  deleteLabel: string;
  downloadLabel: string;
  MenuItem: ComponentType<MenuItemProps>;
  renameLabel: string;
  onDelete: () => void;
  onDownload: () => void;
  onRename: () => void;
};

export const GalleryImageActionsMenu = ({
  MenuItem,
  downloadLabel,
  renameLabel,
  deleteLabel,
  onDownload,
  onRename,
  onDelete,
}: GalleryImageActionsMenuProps) => {
  return (
    <>
      <MenuItem className={GALLERY_MENU_ITEM_CLASS} onSelect={onDownload}>
        <Download aria-hidden className="size-4" />
        {downloadLabel}
      </MenuItem>
      <MenuItem className={GALLERY_MENU_ITEM_CLASS} onSelect={onRename}>
        <PencilLine aria-hidden className="size-4" />
        {renameLabel}
      </MenuItem>
      <MenuItem className={GALLERY_MENU_ITEM_DESTRUCTIVE_CLASS} onSelect={onDelete} variant="destructive">
        <Trash2 aria-hidden className="size-4" />
        {deleteLabel}
      </MenuItem>
    </>
  );
};

export const GALLERY_MENU_PANEL_CLASS = "min-w-[200px]";
