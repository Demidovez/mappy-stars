import { cn } from "@/shared/lib/utils";

export const APP_DROPDOWN_PANEL_CLASS = "rounded-[12px] bg-popover p-1.5 text-popover-foreground shadow-md ring-0";

export const APP_DROPDOWN_LIST_CLASS = cn(APP_DROPDOWN_PANEL_CLASS, "flex flex-col gap-0.5");

export const APP_DROPDOWN_ITEM_CLASS =
  "rounded-[8px] px-3 py-2 text-left text-[15px] font-normal tracking-[0.5px] text-popover-foreground transition-colors duration-150 ease-out";

export const APP_DROPDOWN_ITEM_INTERACTION_CLASS =
  "hover:bg-accent focus:bg-accent focus:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground";

export const APP_DROPDOWN_SEPARATOR_CLASS = "mx-0 my-0.5 h-px bg-border";

export const APP_DROPDOWN_SELECT_CONTENT_CLASS = cn(APP_DROPDOWN_LIST_CLASS, "w-auto! min-w-72 max-w-none ring-0");

export const APP_DROPDOWN_SELECT_ITEM_CLASS = cn(
  APP_DROPDOWN_ITEM_CLASS,
  "w-auto min-w-full whitespace-nowrap pr-10 pl-3 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:text-foreground [&>span:last-child]:min-w-0 [&>span:last-child]:flex-1 [&>span:last-child]:overflow-visible [&>span:last-child]:whitespace-nowrap [&>span:last-child]:text-clip",
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  "data-[state=checked]:bg-accent data-[state=checked]:font-medium",
);
