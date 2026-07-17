import { parseShapeSvgViewBox, stripShapeSvgRoot, tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";

import {
  applyStarMapCustomFrameParams,
  starMapCustomFrameOverflowFraction,
  type StarMapCustomFrameParams,
} from "./custom-frame-params";

import type { StarMapShape } from "@/shared/lib/star-map-config";

/**
 * The box the custom frame artwork is scaled into, in element-local coordinates.
 *
 * Offset anchors the artwork's transparent hole (same semantics as line frames' inner edge):
 * `0` puts the hole flush against the map edge so the ring sits just outside, positive moves
 * the ring away from the map, negative shifts it inward. `holeFraction` is the hole radius as a
 * fraction of half the artwork viewBox side — the target box is then
 * `(mapSide + 2·offset) / holeFraction` so the hole maps onto that edge. Returns `null` when a
 * negative offset leaves no room to draw.
 */
export function starMapCustomFrameTargetBox(
  elementWidth: number,
  elementHeight: number,
  shape: StarMapShape,
  offset: number,
  holeFraction = 1,
): null | { height: number; width: number; x: number; y: number } {
  const hole = Math.min(1, Math.max(0.01, holeFraction));

  if (shape === "circle") {
    const holeSide = Math.min(elementWidth, elementHeight) + 2 * offset;

    if (holeSide <= 0) {
      return null;
    }

    const side = holeSide / hole;

    return {
      x: (elementWidth - side) / 2,
      y: (elementHeight - side) / 2,
      width: side,
      height: side,
    };
  }

  const holeWidth = elementWidth + 2 * offset;
  const holeHeight = elementHeight + 2 * offset;

  if (holeWidth <= 0 || holeHeight <= 0) {
    return null;
  }

  const width = holeWidth / hole;
  const height = holeHeight / hole;
  const x = (elementWidth - width) / 2;
  const y = (elementHeight - height) / 2;

  // `+ 0` normalizes -0 so a zero offset serializes as x="0" in SVG attributes.
  return { x: x + 0, y: y + 0, width, height };
}

function parseExpandableViewBox(viewBox: string): null | { vh: number; vw: number; vx: number; vy: number } {
  const parts = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);

  if (parts.length !== 4) {
    return null;
  }

  const vx = parts[0];
  const vy = parts[1];
  const vw = parts[2];
  const vh = parts[3];

  if (vx === undefined || vy === undefined || vw === undefined || vh === undefined) {
    return null;
  }

  if (![vx, vy, vw, vh].every(Number.isFinite)) {
    return null;
  }

  if (vw <= 0 || vh <= 0) {
    return null;
  }

  return { vx, vy, vw, vh };
}

/**
 * Pads the artwork viewBox and expands the target box by the same fraction so content scale
 * (map fit) stays unchanged while scaled-up star glyphs have room inside the nested `<svg>`
 * viewport — nested `overflow="visible"` alone is not enough: the parent overlay / export
 * still clips to the unpadded box.
 */
export function expandStarMapCustomFrameLayout(
  box: { height: number; width: number; x: number; y: number },
  viewBox: string,
  overflowFraction: number,
): { box: { height: number; width: number; x: number; y: number }; viewBox: string } {
  if (overflowFraction <= 0) {
    return { box, viewBox };
  }

  const parsed = parseExpandableViewBox(viewBox);

  if (!parsed) {
    return { box, viewBox };
  }

  const { vx, vy, vw, vh } = parsed;
  const padX = vw * overflowFraction;
  const padY = vh * overflowFraction;
  const width = box.width * (1 + 2 * overflowFraction);
  const height = box.height * (1 + 2 * overflowFraction);

  return {
    box: {
      x: box.x - (width - box.width) / 2,
      y: box.y - (height - box.height) / 2,
      width,
      height,
    },
    viewBox: `${vx - padX} ${vy - padY} ${vw + 2 * padX} ${vh + 2 * padY}`,
  };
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
  customParams?: StarMapCustomFrameParams;
}): string {
  const tinted = tintShapeSvg(params.rawSvg, params.color, 100);
  const withParams = params.customParams ? applyStarMapCustomFrameParams(tinted, params.customParams) : tinted;
  const overflowFraction = params.customParams ? starMapCustomFrameOverflowFraction(params.customParams) : 0;

  const layout = expandStarMapCustomFrameLayout(
    { x: params.x, y: params.y, width: params.width, height: params.height },
    parseShapeSvgViewBox(withParams),
    overflowFraction,
  );

  const inner = stripShapeSvgRoot(withParams);
  const opacity = Math.min(1, Math.max(0, params.opacityPercent / 100));

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      x="${layout.box.x}"
      y="${layout.box.y}"
      width="${layout.box.width}"
      height="${layout.box.height}"
      viewBox="${layout.viewBox}"
      preserveAspectRatio="xMidYMid meet"
      opacity="${opacity}"
      overflow="visible"
    >
      ${inner}
    </svg>
  `.trim();
}
