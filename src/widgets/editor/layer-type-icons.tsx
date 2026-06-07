import {
  Calendar,
  Frame,
  Globe,
  ImageIcon,
  Minus,
  Stars,
  Type,
} from "lucide-react";

import type { ElementType } from "@/entities/project";
import type { LucideIcon } from "lucide-react";

/**
 * Single place to assign icons to layer types. Change `Icon` for a row to swap
 * the glyph for that kind of layer in the tree (and anywhere else using the map).
 */
export const LAYER_TYPE_ICON_LIST = [
  { type: "star-map" as const, Icon: Stars },
  { type: "date" as const, Icon: Calendar },
  { type: "divider" as const, Icon: Minus },
  { type: "text" as const, Icon: Type },
  { type: "image" as const, Icon: ImageIcon },
  { type: "coordinates" as const, Icon: Globe },
  { type: "canvas-frame" as const, Icon: Frame },
] as const satisfies ReadonlyArray<{ type: ElementType; Icon: LucideIcon }>;

export const LAYER_TYPE_ICONS: Record<ElementType, LucideIcon> =
  LAYER_TYPE_ICON_LIST.reduce(
    (acc, { type, Icon }) => {
      acc[type] = Icon;

      return acc;
    },
    {} as Record<ElementType, LucideIcon>,
  );
