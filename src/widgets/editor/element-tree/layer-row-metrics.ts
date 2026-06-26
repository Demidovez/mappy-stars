/** Fixed list row height (layers + drag placeholder + overlay) to avoid layout shift on DnD. */
export const LAYER_ROW_HEIGHT_PX = 38;

/** Text/icon color on selection change. */
export const LAYER_ROW_COLOR_TRANSITION_CLASS = "transition-colors duration-150 ease-out";

/** Selection and hover fills — opacity animates reliably; background-color to transparent does not. */
export const LAYER_ROW_FILL_TRANSITION_CLASS = "transition-opacity duration-150 ease-out";
