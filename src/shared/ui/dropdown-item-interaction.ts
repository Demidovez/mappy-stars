/** Subtle brand-tinted surface (7% opacity); neutral tint in dark mode. */
export const BRAND_SUBTLE_SURFACE_CLASS = "bg-[#00373e]/7 dark:bg-foreground/10";

/** Hover/focus highlight for dropdown and select list items (matches account avatar trigger). */
export const DROPDOWN_ITEM_HIGHLIGHT_CLASS =
  "hover:bg-[#00373e]/7 focus:bg-[#00373e]/7 data-highlighted:bg-[#00373e]/7 dark:hover:bg-foreground/10 dark:focus:bg-foreground/10 dark:data-highlighted:bg-foreground/10";

/** Hover/expanded background for icon and ghost buttons (matches account avatar trigger). */
export const ICON_BUTTON_HOVER_CLASS =
  "hover:bg-[#00373e]/7 aria-expanded:bg-[#00373e]/7 data-[state=delayed-open]:bg-[#00373e]/7 data-[state=instant-open]:bg-[#00373e]/7 data-[state=open]:bg-[#00373e]/7 dark:hover:bg-foreground/10 dark:aria-expanded:bg-foreground/10 dark:data-[state=delayed-open]:bg-foreground/10 dark:data-[state=instant-open]:bg-foreground/10 dark:data-[state=open]:bg-foreground/10";

/** Pressed state — slightly stronger than hover. */
export const ICON_BUTTON_ACTIVE_CLASS = "active:bg-[#00373e]/10 dark:active:bg-foreground/15";

/** Selected/checked background — same tint as hover. */
export const DROPDOWN_ITEM_SELECTED_CLASS = "bg-[#00373e]/7 font-medium dark:bg-foreground/10";

export const DROPDOWN_ITEM_CHECKED_CLASS =
  "data-[state=checked]:bg-[#00373e]/7 data-[state=checked]:font-medium dark:data-[state=checked]:bg-foreground/10";

/** Skips brand highlight when Radix menu item uses `data-variant=destructive`. */
export const DROPDOWN_MENU_ITEM_HIGHLIGHT_CLASS =
  "not-data-[variant=destructive]:hover:bg-[#00373e]/7 not-data-[variant=destructive]:focus:bg-[#00373e]/7 not-data-[variant=destructive]:data-highlighted:bg-[#00373e]/7 not-data-[variant=destructive]:dark:hover:bg-foreground/10 not-data-[variant=destructive]:dark:focus:bg-foreground/10 not-data-[variant=destructive]:dark:data-highlighted:bg-foreground/10";
