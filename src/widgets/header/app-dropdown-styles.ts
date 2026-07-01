import { cn } from "@/shared/lib/utils";
import {
  DROPDOWN_ITEM_CHECKED_CLASS,
  DROPDOWN_ITEM_HIGHLIGHT_CLASS,
  DROPDOWN_ITEM_SELECTED_CLASS,
} from "@/shared/ui/dropdown-item-interaction";
import { DROPDOWN_PANEL_SHADOW_CLASS } from "@/shared/ui/dropdown-panel-shadow";

export const APP_DROPDOWN_PANEL_CLASS = cn(
  "rounded-[12px] bg-popover p-1.5 text-popover-foreground ring-0",
  DROPDOWN_PANEL_SHADOW_CLASS,
);

export const APP_DROPDOWN_LIST_CLASS = cn(APP_DROPDOWN_PANEL_CLASS, "flex flex-col gap-0.5");

export const APP_DROPDOWN_ITEM_CLASS =
  "rounded-[8px] px-3 py-2 text-left text-[15px] font-normal tracking-[0.5px] text-popover-foreground transition-colors duration-150 ease-out";

export const APP_DROPDOWN_ITEM_INTERACTION_CLASS = cn(
  DROPDOWN_ITEM_HIGHLIGHT_CLASS,
  "focus:text-accent-foreground data-highlighted:text-accent-foreground",
);

export const APP_DROPDOWN_ITEM_SELECTED_CLASS = DROPDOWN_ITEM_SELECTED_CLASS;

export const APP_DROPDOWN_SEPARATOR_CLASS = "mx-0 my-0.5 h-px bg-border";

export const APP_DROPDOWN_MENU_ITEM_CLASS = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "flex cursor-pointer items-center gap-2 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
);

export const APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS = cn(
  APP_DROPDOWN_MENU_ITEM_CLASS,
  "text-destructive focus:bg-destructive/10 focus:text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive hover:bg-destructive/10 [&_svg]:text-destructive",
);

export const APP_DROPDOWN_CONTENT_CLASS = cn(APP_DROPDOWN_PANEL_CLASS, "flex min-w-48 flex-col gap-0.5 ring-0");

export const APP_DROPDOWN_SELECT_CONTENT_CLASS = cn(APP_DROPDOWN_LIST_CLASS, "ring-0");

export const APP_DROPDOWN_SELECT_ITEM_CLASS = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "w-full whitespace-nowrap px-3 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:text-foreground",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  DROPDOWN_ITEM_CHECKED_CLASS,
);
