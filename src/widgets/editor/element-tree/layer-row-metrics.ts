/** Fixed list row height (layers + drag placeholder + overlay) to avoid layout shift on DnD. */
export const LAYER_ROW_HEIGHT_PX = 38;

/** Touch / drag-handle rows — fits the 44px grip without clipping. */
export const LAYER_ROW_HEIGHT_TOUCH_PX = 44;

export function resolveLayerRowHeightPx(showDragHandle: boolean): number {
  return showDragHandle ? LAYER_ROW_HEIGHT_TOUCH_PX : LAYER_ROW_HEIGHT_PX;
}

/** Hover-only color tween on unselected rows (selection snaps instantly to avoid washed-out overlays). */
export const LAYER_ROW_HOVER_COLOR_TRANSITION_CLASS = "transition-colors duration-150 ease-out";

/** Hover fill overlay — opacity tweens reliably; background-color from transparent does not. */
export const LAYER_ROW_HOVER_FILL_TRANSITION_CLASS = "transition-opacity duration-150 ease-out";

/** Unselected row hover tint (matches dropdown/icon hover). */
export const LAYER_ROW_HOVER_FILL_CLASS = "bg-[#00373e]/7 dark:bg-foreground/10";

/** Selected row — matches Layers tab active state (`dark:bg-white`, not `bg-primary`). */
export const LAYER_ROW_SELECTED_FILL_CLASS = "bg-[#00373e] hover:bg-[#00373e] dark:bg-white dark:hover:bg-white";

export const LAYER_ROW_SELECTED_FOREGROUND_CLASS = "text-white dark:text-[#00373e]";
