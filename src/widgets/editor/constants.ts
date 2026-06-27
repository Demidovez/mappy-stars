import { Calendar, Frame, Globe, ImageIcon, Minus, Type } from "lucide-react";

import { StarMapLayerIcon } from "./icons/StarMapLayerIcon";

import type { LayerTypeIcon } from "./layer-type-icon-props";
import type { ElementType } from "@/entities/project";

/**
 * Single place to assign icons to layer types. Change `Icon` for a row to swap
 * the glyph for that kind of layer in the tree (and anywhere else using the map).
 */
export const LAYER_TYPE_ICON_LIST = [
  { type: "star-map" as const, Icon: StarMapLayerIcon },
  { type: "date" as const, Icon: Calendar },
  { type: "divider" as const, Icon: Minus },
  { type: "text" as const, Icon: Type },
  { type: "image" as const, Icon: ImageIcon },
  { type: "coordinates" as const, Icon: Globe },
  { type: "canvas-frame" as const, Icon: Frame },
] as const satisfies ReadonlyArray<{ Icon: LayerTypeIcon; type: ElementType }>;

export const LAYER_TYPE_ICONS: Record<ElementType, LayerTypeIcon> = LAYER_TYPE_ICON_LIST.reduce(
  (acc, { type, Icon }) => {
    acc[type] = Icon;

    return acc;
  },
  {} as Record<ElementType, LayerTypeIcon>,
);
