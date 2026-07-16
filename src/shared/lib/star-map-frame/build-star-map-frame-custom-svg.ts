import { parseShapeSvgViewBox, stripShapeSvgRoot, tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";

import type { StarMapShape } from "@/shared/lib/star-map-config";

/**
 * The box the custom frame artwork is scaled into, in element-local coordinates: the map box
 * (centered square of side `min(w, h)` for circle, the full element box for rect) expanded by
 * `offset` on all sides — `0` puts the artwork edge at the map edge, positive moves it away
 * from the map, negative shifts it inward. Returns `null` when a negative offset leaves no
 * room to draw.
 */
export function starMapCustomFrameTargetBox(
  elementWidth: number,
  elementHeight: number,
  shape: StarMapShape,
  offset: number,
): null | { height: number; width: number; x: number; y: number } {
  if (shape === "circle") {
    const side = Math.min(elementWidth, elementHeight) + 2 * offset;

    if (side <= 0) {
      return null;
    }

    return {
      x: (elementWidth - side) / 2,
      y: (elementHeight - side) / 2,
      width: side,
      height: side,
    };
  }

  const width = elementWidth + 2 * offset;
  const height = elementHeight + 2 * offset;

  if (width <= 0 || height <= 0) {
    return null;
  }

  // `+ 0` normalizes -0 so a zero offset serializes as x="0" in SVG attributes.
  return { x: -offset + 0, y: -offset + 0, width, height };
}

/**
 * Wraps a normalized `public/star-map-frames/` asset in a nested `<svg>` scaled uniformly into
 * the target box. Deliberately NOT `scaleTintedShapeSvg`: that helper pads the viewBox by 6.25%
 * vertically (for divider shapes whose ink bleeds), which would misalign the ring from the map
 * edge. Opacity goes on the wrapper because `stripShapeSvgRoot` drops the tinted root tag.
 */
export function buildStarMapCustomFrameSvg(params: {
  color: string;
  height: number;
  opacityPercent: number;
  rawSvg: string;
  width: number;
  x: number;
  y: number;
}): string {
  const tinted = tintShapeSvg(params.rawSvg, params.color, 100);
  const viewBox = parseShapeSvgViewBox(tinted);
  const inner = stripShapeSvgRoot(tinted);
  const opacity = Math.min(1, Math.max(0, params.opacityPercent / 100));

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      x="${params.x}"
      y="${params.y}"
      width="${params.width}"
      height="${params.height}"
      viewBox="${viewBox}"
      preserveAspectRatio="xMidYMid meet"
      opacity="${opacity}"
      overflow="visible"
    >
      ${inner}
    </svg>
  `.trim();
}
