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
): { height: number; width: number; x: number; y: number } {
  const innerW = Math.max(0, posterW - 2 * inset);
  const innerH = Math.max(0, posterH - 2 * inset);
  const edgeW = Math.max(0, innerW - 2 * cornerW);
  const edgeH = Math.max(0, innerH - 2 * cornerH);

  // Edge thickness must match the corners it abuts — `cornerH` for the horizontal edges and `cornerW`
  // for the vertical edges — otherwise a frame whose slice insets differ per axis leaves a corner gap.
  switch (region) {
    case "topLeft":
      return { x: inset, y: inset, width: cornerW, height: cornerH };
    case "top":
      return { x: inset + cornerW, y: inset, width: edgeW, height: cornerH };
    case "topRight":
      return { x: inset + innerW - cornerW, y: inset, width: cornerW, height: cornerH };
    case "left":
      return { x: inset, y: inset + cornerH, width: cornerW, height: edgeH };
    case "right":
      return { x: inset + innerW - cornerW, y: inset + cornerH, width: cornerW, height: edgeH };
    case "bottomLeft":
      return { x: inset, y: inset + innerH - cornerH, width: cornerW, height: cornerH };
    case "bottom":
      return { x: inset + cornerW, y: inset + innerH - cornerH, width: edgeW, height: cornerH };
    case "bottomRight":
      return { x: inset + innerW - cornerW, y: inset + innerH - cornerH, width: cornerW, height: cornerH };
  }
}

function buildViewFragment(
  tintedSourceSvg: string,
  view: RegionViewBox,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
): string {
  if (destW <= 0 || destH <= 0 || view.width <= 0 || view.height <= 0) {
    return "";
  }

  const inner = stripShapeSvgRoot(tintedSourceSvg);
  const viewBox = `${view.x} ${view.y} ${view.width} ${view.height}`;

  // Clip each region to its slice window: a nine-slice source is a complete frame, so without
  // clipping every region would also paint the source's other three borders (they bleed inward).
  return `
    <svg
      x="${destX}"
      y="${destY}"
      width="${destW}"
      height="${destH}"
      viewBox="${viewBox}"
      preserveAspectRatio="none"
      overflow="hidden"
    >
      ${inner}
    </svg>
  `.trim();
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
  return buildViewFragment(tintedSourceSvg, regionViewBox(region, sourceW, sourceH, slice), destX, destY, destW, destH);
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

/**
 * How edge bands adapt to non-square posters:
 * - `stretch`  — one band stretched across the edge (best for plain line edges).
 * - `tile`     — the band repeated at natural size (best for a source authored as a seamless repeat).
 * - `tile-mirror` — repeated, flipping every other tile so adjacent tiles meet the same edge. This makes
 *   hand-drawn / non-seamless strips join without a visible jog, at the cost of alternating the motif's
 *   direction (invisible for symmetric motifs like beads, scallops, pins).
 */
export type FrameNineSliceTileMode = "stretch" | "tile" | "tile-mirror";

type EdgeRegion = "bottom" | "left" | "right" | "top";

function isTilingMode(tileMode: FrameNineSliceTileMode): boolean {
  return tileMode === "tile" || tileMode === "tile-mirror";
}

/** Hard cap so a tiny motif on a huge poster can't emit an unbounded number of fragments. */
const MAX_EDGE_TILES = 512;

function isEdgeRegion(region: NineSliceRegion): region is EdgeRegion {
  return region === "top" || region === "bottom" || region === "left" || region === "right";
}

type Placement = { height: number; width: number; x: number; y: number };

/** Position of the `index`-th tile along an edge strip. */
function edgeTilePlacement(horizontal: boolean, strip: Placement, offset: number, tileSpan: number): Placement {
  if (horizontal) {
    return { x: strip.x + offset, y: strip.y, width: tileSpan, height: strip.height };
  }

  return { x: strip.x, y: strip.y + offset, width: strip.width, height: tileSpan };
}

/** Flip a placed tile about its own centre (horizontal edges flip in x, vertical edges in y). */
function mirrorTileFragment(
  fragment: string,
  horizontal: boolean,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
): string {
  const flip = horizontal
    ? `translate(${destX * 2 + destW} 0) scale(-1 1)`
    : `translate(0 ${destY * 2 + destH}) scale(1 -1)`;

  return `<g transform="${flip}">${fragment}</g>`;
}

/** A run of pieces along an edge strip: either a full band tile or a partial band cut. */
type EdgePiece = {
  flip: boolean;
  /** Length of the piece along the strip, px. */
  span: number;
  /** Length of the shown band portion, source units. */
  subLen: number;
  /** Offset of the shown band portion from the band start, source units. */
  subStart: number;
};

/**
 * Piece sequence for a mirrored strip: full tiles at their NATURAL size (no stretch), alternately
 * flipped so every junction meets the same source column, plus one small mirrored pair in the centre
 * that absorbs the leftover span. The pair shows the same band portion twice (once flipped), so both
 * of its outer edges present the same column as the junction it was inserted into — it is invisible
 * to the alternation. An odd tile count keeps both strip ends unflipped so they match the corners.
 */
function mirroredEdgePieces(span: number, naturalTilePx: number, bandLenSource: number): EdgePiece[] {
  let tileCount = Math.min(MAX_EDGE_TILES, Math.floor(span / naturalTilePx));

  if (tileCount % 2 === 0) {
    tileCount -= 1;
  }

  if (tileCount < 1) {
    // Strip shorter than one natural tile: a single squeezed tile is the only option.
    return [{ flip: false, span, subStart: 0, subLen: bandLenSource }];
  }

  const pairSpan = (span - tileCount * naturalTilePx) / 2;
  const pieces: EdgePiece[] = [];
  const tilesBeforePair = Math.ceil(tileCount / 2);

  for (let index = 0; index < tileCount; index += 1) {
    pieces.push({ flip: index % 2 === 1, span: naturalTilePx, subStart: 0, subLen: bandLenSource });

    if (index === tilesBeforePair - 1 && pairSpan > 0.01) {
      // The centre pair continues from whichever band column the previous tile ended on: an
      // unflipped tile ends on the band END column, a flipped one on the band START column.
      const pairSubLen = (pairSpan / naturalTilePx) * bandLenSource;
      const prevEndsAtBandEnd = index % 2 === 0;
      const subStart = prevEndsAtBandEnd ? bandLenSource - pairSubLen : 0;

      pieces.push({ flip: prevEndsAtBandEnd, span: pairSpan, subStart, subLen: pairSubLen });
      pieces.push({ flip: !prevEndsAtBandEnd, span: pairSpan, subStart, subLen: pairSubLen });
    }
  }

  return pieces;
}

/** Piece sequence for a plain tiled strip: near-natural tiles stretched to divide the span evenly. */
function plainEdgePieces(span: number, naturalTilePx: number, bandLenSource: number): EdgePiece[] {
  const tileCount = Math.min(MAX_EDGE_TILES, Math.max(1, Math.round(span / naturalTilePx)));
  const tileSpan = span / tileCount;

  return Array.from({ length: tileCount }, () => ({
    flip: false,
    span: tileSpan,
    subLen: bandLenSource,
    subStart: 0,
  }));
}

/**
 * Repeat an edge's middle band along the strip instead of stretching it, so a decorative motif keeps
 * its natural proportions on non-square posters. Plain `tile` divides the strip evenly into
 * near-natural tiles (right for seamlessly-authored bands). `mirror` keeps tiles at their exact
 * natural size and hides every junction by flipping — see {@link mirroredEdgePieces}.
 */
function buildTiledEdgeFragments(
  tintedSourceSvg: string,
  region: EdgeRegion,
  sourceW: number,
  sourceH: number,
  slice: FrameSliceInsets,
  placement: { height: number; width: number; x: number; y: number },
  scale: number,
  mirror: boolean,
): string[] {
  const horizontal = region === "top" || region === "bottom";
  const band = regionViewBox(region, sourceW, sourceH, slice);
  const bandLenSource = horizontal ? band.width : band.height;
  const naturalTilePx = bandLenSource * scale;
  const span = horizontal ? placement.width : placement.height;

  if (naturalTilePx <= 0 || span <= 0) {
    return [
      buildRegionFragment(
        tintedSourceSvg,
        region,
        sourceW,
        sourceH,
        slice,
        placement.x,
        placement.y,
        placement.width,
        placement.height,
      ),
    ];
  }

  const pieces: EdgePiece[] = mirror
    ? mirroredEdgePieces(span, naturalTilePx, bandLenSource)
    : plainEdgePieces(span, naturalTilePx, bandLenSource);

  const fragments: string[] = [];

  let offset = 0;

  for (const piece of pieces) {
    const tile = edgeTilePlacement(horizontal, placement, offset, piece.span);

    offset += piece.span;

    const view: RegionViewBox = horizontal
      ? { x: band.x + piece.subStart, y: band.y, width: piece.subLen, height: band.height }
      : { x: band.x, y: band.y + piece.subStart, width: band.width, height: piece.subLen };

    const fragment = buildViewFragment(tintedSourceSvg, view, tile.x, tile.y, tile.width, tile.height);

    if (!fragment) {
      continue;
    }

    fragments.push(
      piece.flip ? mirrorTileFragment(fragment, horizontal, tile.x, tile.y, tile.width, tile.height) : fragment,
    );
  }

  return fragments;
}

export function buildCanvasFrameNineSliceMarkup(
  tintedSourceSvg: string,
  options: {
    frameThickness: number;
    inset: number;
    posterH: number;
    posterW: number;
    slice: FrameSliceInsets;
    sourceSize: { height: number; width: number };
    tileMode?: FrameNineSliceTileMode;
  },
): string {
  const { frameThickness, inset, posterH, posterW, slice, sourceSize, tileMode = "stretch" } = options;
  const scale = frameThickness / Math.max(1, slice.top);
  const cornerW = slice.left * scale;
  const cornerH = slice.top * scale;

  const fragments = NINE_SLICE_REGIONS.flatMap((region) => {
    const placement = regionPlacement(region, posterW, posterH, inset, cornerW, cornerH);

    if (isTilingMode(tileMode) && isEdgeRegion(region)) {
      return buildTiledEdgeFragments(
        tintedSourceSvg,
        region,
        sourceSize.width,
        sourceSize.height,
        slice,
        placement,
        scale,
        tileMode === "tile-mirror",
      );
    }

    return [
      buildRegionFragment(
        tintedSourceSvg,
        region,
        sourceSize.width,
        sourceSize.height,
        slice,
        placement.x,
        placement.y,
        placement.width,
        placement.height,
      ),
    ];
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
