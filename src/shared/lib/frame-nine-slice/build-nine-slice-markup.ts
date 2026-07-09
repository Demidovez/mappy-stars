import { stripShapeSvgRoot } from "@/shared/lib/shape-assets/tint-shape-svg";

import type { FrameSliceInsets } from "./slice-insets";

type NineSliceRegion = "bottom" | "bottomLeft" | "bottomRight" | "left" | "right" | "top" | "topLeft" | "topRight";

type RegionViewBox = {
  height: number;
  width: number;
  x: number;
  y: number;
};

function regionViewBox(
  region: NineSliceRegion,
  sourceW: number,
  sourceH: number,
  slice: FrameSliceInsets,
): RegionViewBox {
  const centerW = Math.max(0, sourceW - slice.left - slice.right);
  const centerH = Math.max(0, sourceH - slice.top - slice.bottom);

  switch (region) {
    case "topLeft":
      return { x: 0, y: 0, width: slice.left, height: slice.top };
    case "top":
      return { x: slice.left, y: 0, width: centerW, height: slice.top };
    case "topRight":
      return { x: slice.left + centerW, y: 0, width: slice.right, height: slice.top };
    case "left":
      return { x: 0, y: slice.top, width: slice.left, height: centerH };
    case "right":
      return { x: slice.left + centerW, y: slice.top, width: slice.right, height: centerH };
    case "bottomLeft":
      return { x: 0, y: slice.top + centerH, width: slice.left, height: slice.bottom };
    case "bottom":
      return { x: slice.left, y: slice.top + centerH, width: centerW, height: slice.bottom };
    case "bottomRight":
      return { x: slice.left + centerW, y: slice.top + centerH, width: slice.right, height: slice.bottom };
  }
}

function regionPlacement(
  region: NineSliceRegion,
  posterW: number,
  posterH: number,
  inset: number,
  cornerW: number,
  cornerH: number,
  frameThickness: number,
): { height: number; width: number; x: number; y: number } {
  const innerW = Math.max(0, posterW - 2 * inset);
  const innerH = Math.max(0, posterH - 2 * inset);
  const edgeW = Math.max(0, innerW - 2 * cornerW);
  const edgeH = Math.max(0, innerH - 2 * cornerH);

  switch (region) {
    case "topLeft":
      return { x: inset, y: inset, width: cornerW, height: cornerH };
    case "top":
      return { x: inset + cornerW, y: inset, width: edgeW, height: frameThickness };
    case "topRight":
      return { x: inset + innerW - cornerW, y: inset, width: cornerW, height: cornerH };
    case "left":
      return { x: inset, y: inset + cornerH, width: frameThickness, height: edgeH };
    case "right":
      return { x: inset + innerW - frameThickness, y: inset + cornerH, width: frameThickness, height: edgeH };
    case "bottomLeft":
      return { x: inset, y: inset + innerH - cornerH, width: cornerW, height: cornerH };
    case "bottom":
      return { x: inset + cornerW, y: inset + innerH - frameThickness, width: edgeW, height: frameThickness };
    case "bottomRight":
      return { x: inset + innerW - cornerW, y: inset + innerH - cornerH, width: cornerW, height: cornerH };
  }
}

function buildRegionFragment(
  tintedSourceSvg: string,
  region: NineSliceRegion,
  sourceW: number,
  sourceH: number,
  slice: FrameSliceInsets,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
): string {
  if (destW <= 0 || destH <= 0) {
    return "";
  }

  const view = regionViewBox(region, sourceW, sourceH, slice);

  if (view.width <= 0 || view.height <= 0) {
    return "";
  }

  const inner = stripShapeSvgRoot(tintedSourceSvg);
  const viewBox = `${view.x} ${view.y} ${view.width} ${view.height}`;

  return `
    <svg
      x="${destX}"
      y="${destY}"
      width="${destW}"
      height="${destH}"
      viewBox="${viewBox}"
      preserveAspectRatio="none"
      overflow="visible"
    >
      ${inner}
    </svg>
  `.trim();
}

const NINE_SLICE_REGIONS: NineSliceRegion[] = [
  "topLeft",
  "top",
  "topRight",
  "left",
  "right",
  "bottomLeft",
  "bottom",
  "bottomRight",
];

export function buildCanvasFrameNineSliceMarkup(
  tintedSourceSvg: string,
  options: {
    frameThickness: number;
    inset: number;
    posterH: number;
    posterW: number;
    slice: FrameSliceInsets;
    sourceSize: { height: number; width: number };
  },
): string {
  const { frameThickness, inset, posterH, posterW, slice, sourceSize } = options;
  const scale = frameThickness / Math.max(1, slice.top);
  const cornerW = slice.left * scale;
  const cornerH = slice.top * scale;

  const fragments = NINE_SLICE_REGIONS.map((region) => {
    const placement = regionPlacement(region, posterW, posterH, inset, cornerW, cornerH, frameThickness);

    return buildRegionFragment(
      tintedSourceSvg,
      region,
      sourceSize.width,
      sourceSize.height,
      slice,
      placement.x,
      placement.y,
      placement.width,
      placement.height,
    );
  }).filter(Boolean);

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 ${posterW} ${posterH}"
      width="100%"
      height="100%"
      preserveAspectRatio="none"
    >
      ${fragments.join("\n")}
    </svg>
  `.trim();
}
