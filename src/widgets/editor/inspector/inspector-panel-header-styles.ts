import { cn } from "@/shared/lib/utils";
import { ICON_BUTTON_HOVER_CLASS } from "@/shared/ui/dropdown-item-interaction";

export const INSPECTOR_PANEL_HEADER_CARD_CONTENT_CLASS = "gap-0 px-4 py-3";

export const INSPECTOR_PANEL_HEADER_ROW_CLASS = "flex min-h-8 min-w-0 items-center";

export const INSPECTOR_LAYER_HEADER_ICON_BUTTON_CLASS = cn(
  "size-8 shrink-0 rounded-xl text-muted-foreground hover:text-foreground aria-expanded:text-foreground",
  ICON_BUTTON_HOVER_CLASS,
);

/** Back arrow in layer selection header — same chrome as {@link InspectorLayerActionsMenu} trigger. */
export const INSPECTOR_SELECTION_BACK_BUTTON_CLASS = INSPECTOR_LAYER_HEADER_ICON_BUTTON_CLASS;
