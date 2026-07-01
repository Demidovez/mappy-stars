/** Subtle brand-tinted surface (7% opacity). */
export const BRAND_SUBTLE_SURFACE_CLASS = "bg-[#00373e]/7";

/** Hover/focus highlight for dropdown and select list items (matches account avatar trigger). */
export const DROPDOWN_ITEM_HIGHLIGHT_CLASS =
  "hover:bg-[#00373e]/7 focus:bg-[#00373e]/7 data-highlighted:bg-[#00373e]/7";

/** Hover/expanded background for icon and ghost buttons (matches account avatar trigger). */
export const ICON_BUTTON_HOVER_CLASS =
  "hover:bg-[#00373e]/7 aria-expanded:bg-[#00373e]/7 data-[state=delayed-open]:bg-[#00373e]/7 data-[state=instant-open]:bg-[#00373e]/7 data-[state=open]:bg-[#00373e]/7";

/** Pressed state — slightly stronger than hover. */
export const ICON_BUTTON_ACTIVE_CLASS = "active:bg-[#00373e]/10";

/** Selected/checked background — same tint as hover. */
export const DROPDOWN_ITEM_SELECTED_CLASS = "bg-[#00373e]/7 font-medium";

export const DROPDOWN_ITEM_CHECKED_CLASS = "data-[state=checked]:bg-[#00373e]/7 data-[state=checked]:font-medium";

/** Skips brand highlight when Radix menu item uses `data-variant=destructive`. */
export const DROPDOWN_MENU_ITEM_HIGHLIGHT_CLASS =
  "not-data-[variant=destructive]:hover:bg-[#00373e]/7 not-data-[variant=destructive]:focus:bg-[#00373e]/7 not-data-[variant=destructive]:data-highlighted:bg-[#00373e]/7";
