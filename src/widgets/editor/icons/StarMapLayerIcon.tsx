import { cn } from "@/shared/lib/utils";

import type { LayerTypeIconProps } from "@/widgets/editor/layer-type-icon-props";

const LIGHT_DISC_FILL = "#00373e";
const LIGHT_STAR_FILL = "#ffffff";
const DARK_DISC_FILL = "currentColor";
const DARK_STAR_FILL = "var(--background)";
const DARK_SELECTED_STAR_FILL = "var(--primary)";

const STAR_PATHS = [
  "M175.55,236.03c0-60.23-62.204-62.204-62.204-62.204c60.23,0,62.204-62.204,62.204-62.204c0,60.23,62.204,62.204,62.204,62.204C177.524,173.827,175.55,236.03,175.55,236.03z",
  "M175.981,378.54c0-30.88-31.892-31.892-31.892-31.892c30.88,0,31.892-31.892,31.892-31.892c0,30.88,31.892,31.892,31.892,31.892C176.995,346.648,175.981,378.54,175.981,378.54z",
  "M314.109,355.268c0-98.968-102.214-102.214-102.214-102.214c98.968,0,102.214-102.214,102.214-102.214c0,98.968,102.214,102.214,102.214,102.214C317.356,253.054,314.109,355.268,314.109,355.268z",
] as const;

const StarMapGlyph = ({ discFill, starFill }: { discFill: string; starFill: string }) => {
  return (
    <>
      <circle cx="256" cy="256" fill={discFill} r="256" />
      {STAR_PATHS.map((path) => (
        <path d={path} fill={starFill} key={path} />
      ))}
    </>
  );
};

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
