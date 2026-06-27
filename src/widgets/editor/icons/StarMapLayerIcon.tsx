import { cn } from "@/shared/lib/utils";

import type { LayerTypeIconProps } from "@/widgets/editor/layer-type-icon-props";

const STAR_MAP_DISC_FILL = "#00373e";
const STAR_MAP_STAR_FILL = "#ffffff";

const STAR_PATHS = [
  "M175.55,236.03c0-60.23-62.204-62.204-62.204-62.204c60.23,0,62.204-62.204,62.204-62.204c0,60.23,62.204,62.204,62.204,62.204C177.524,173.827,175.55,236.03,175.55,236.03z",
  "M175.981,378.54c0-30.88-31.892-31.892-31.892-31.892c30.88,0,31.892-31.892,31.892-31.892c0,30.88,31.892,31.892,31.892,31.892C176.995,346.648,175.981,378.54,175.981,378.54z",
  "M314.109,355.268c0-98.968-102.214-102.214-102.214-102.214c98.968,0,102.214-102.214,102.214-102.214c0,98.968,102.214,102.214,102.214,102.214C317.356,253.054,314.109,355.268,314.109,355.268z",
] as const;

/** Star-map layer glyph: green disc + white stars; inverted on selected layer rows. */
export const StarMapLayerIcon = ({ className, selected = false }: LayerTypeIconProps) => {
  const discFill = selected ? STAR_MAP_STAR_FILL : STAR_MAP_DISC_FILL;
  const starFill = selected ? STAR_MAP_DISC_FILL : STAR_MAP_STAR_FILL;

  return (
    <svg aria-hidden className={cn("shrink-0", className)} viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
      <circle cx="256" cy="256" fill={discFill} r="256" />
      {STAR_PATHS.map((path) => (
        <path d={path} fill={starFill} key={path} />
      ))}
    </svg>
  );
};
