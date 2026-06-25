import { cn } from "@/shared/lib/utils";
import { DROPDOWN_PANEL_SHADOW_CLASS } from "@/shared/ui/dropdown-panel-shadow";

export const APP_DROPDOWN_PANEL_CLASS = cn(
  "rounded-[12px] bg-popover p-1.5 text-popover-foreground ring-0",
  DROPDOWN_PANEL_SHADOW_CLASS,
);

export const APP_DROPDOWN_LIST_CLASS = cn(APP_DROPDOWN_PANEL_CLASS, "flex flex-col gap-0.5");

export const APP_DROPDOWN_ITEM_CLASS =
  "rounded-[8px] px-3 py-2 text-left text-[15px] font-normal tracking-[0.5px] text-popover-foreground transition-colors duration-150 ease-out";

export const APP_DROPDOWN_ITEM_INTERACTION_CLASS =
  "hover:bg-accent focus:bg-accent focus:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground";

export const APP_DROPDOWN_SEPARATOR_CLASS = "mx-0 my-0.5 h-px bg-border";

export const APP_DROPDOWN_SELECT_CONTENT_CLASS = cn(APP_DROPDOWN_LIST_CLASS, "ring-0");

export const APP_DROPDOWN_SELECT_ITEM_CLASS = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "w-full whitespace-nowrap px-3 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:text-foreground",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  "data-[state=checked]:bg-accent data-[state=checked]:font-medium",
);
