import { cn } from "@/shared/lib/utils";

import { StarMapGlyph } from "./StarMapGlyph";

import type { LayerTypeIconProps } from "@/widgets/editor/layer-type-icon-props";

const LIGHT_DISC_FILL = "#00373e";
const LIGHT_STAR_FILL = "#ffffff";
const DARK_DISC_FILL = "currentColor";
const DARK_STAR_FILL = "var(--background)";
const DARK_SELECTED_STAR_FILL = "#ffffff";

/** Star-map layer glyph: green disc + white stars in light mode; muted disc + dark stars in dark mode. */
export const StarMapLayerIcon = ({ className, selected = false }: LayerTypeIconProps) => {
  const lightDiscFill = selected ? LIGHT_STAR_FILL : LIGHT_DISC_FILL;
  const lightStarFill = selected ? LIGHT_DISC_FILL : LIGHT_STAR_FILL;
  const darkDiscFill = DARK_DISC_FILL;
  const darkStarFill = selected ? DARK_SELECTED_STAR_FILL : DARK_STAR_FILL;

  return (
    <svg aria-hidden className={cn("shrink-0", className)} viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
      <g className="dark:hidden">
        <StarMapGlyph discFill={lightDiscFill} starFill={lightStarFill} />
      </g>
      <g className="hidden dark:block">
        <StarMapGlyph discFill={darkDiscFill} starFill={darkStarFill} />
      </g>
    </svg>
  );
};
