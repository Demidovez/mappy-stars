import { cn } from "@/shared/lib/utils";

export const MARKETING_DROPDOWN_PANEL_CLASS =
  "rounded-[12px] border border-[#00373e]/12 bg-white p-1.5 shadow-[0_12px_40px_rgba(0,55,62,0.12)]";

export const MARKETING_DROPDOWN_LIST_CLASS = cn(MARKETING_DROPDOWN_PANEL_CLASS, "flex flex-col gap-0.5");

export const MARKETING_DROPDOWN_ITEM_CLASS =
  "rounded-[8px] px-3 py-2 text-left text-[17px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-150 ease-out";

export const MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS =
  "hover:bg-[#00373e]/6 focus:bg-[#00373e]/6 focus:text-[#00373e] data-highlighted:bg-[#00373e]/6 data-highlighted:text-[#00373e]";

export const MARKETING_DROPDOWN_ITEM_SELECTED_CLASS = "bg-[#00373e]/12 font-medium";

export const MARKETING_DROPDOWN_SEPARATOR_CLASS = "mx-0 my-0.5 h-px bg-[#00373e]/10";
