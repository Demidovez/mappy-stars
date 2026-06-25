import { cn } from "@/shared/lib/utils";
import { DROPDOWN_PANEL_SHADOW_CLASS } from "@/shared/ui/dropdown-panel-shadow";

import { MARKETING_LIGHT_CLASS } from "./marketing-light-class";

export { MARKETING_LIGHT_CLASS } from "./marketing-light-class";

export const MARKETING_DROPDOWN_PANEL_CLASS = cn(
  MARKETING_LIGHT_CLASS,
  "rounded-[12px] bg-white p-1.5 text-[#00373e]",
  DROPDOWN_PANEL_SHADOW_CLASS,
);

export const MARKETING_DROPDOWN_LIST_CLASS = cn(MARKETING_DROPDOWN_PANEL_CLASS, "flex flex-col gap-0.5");

export const MARKETING_DROPDOWN_ITEM_CLASS =
  "rounded-[8px] px-3 py-2 text-left text-[15px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-150 ease-out";

export const MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS =
  "hover:bg-[#00373e]/6 focus:bg-[#00373e]/6 focus:text-[#00373e] data-highlighted:bg-[#00373e]/6 data-highlighted:text-[#00373e]";

export const MARKETING_DROPDOWN_ITEM_SELECTED_CLASS = "bg-[#00373e]/12 font-medium";

export const MARKETING_DROPDOWN_SEPARATOR_CLASS = "mx-0 my-0.5 h-px bg-[#00373e]/10";

export const MARKETING_DROPDOWN_SELECT_CONTENT_CLASS = cn(
  MARKETING_DROPDOWN_LIST_CLASS,
  "w-auto! min-w-72 max-w-none text-[#00373e] ring-0",
);

export const MARKETING_DROPDOWN_SELECT_ITEM_CLASS = cn(
  MARKETING_DROPDOWN_ITEM_CLASS,
  "w-auto min-w-full whitespace-nowrap pr-10 pl-3 outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:text-[#00373e] [&>span:last-child]:min-w-0 [&>span:last-child]:flex-1 [&>span:last-child]:overflow-visible [&>span:last-child]:whitespace-nowrap [&>span:last-child]:text-clip",
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  "data-[state=checked]:bg-[#00373e]/12 data-[state=checked]:font-medium",
);
