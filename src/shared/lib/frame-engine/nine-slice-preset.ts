import type { Rect } from "./geometry";
import type { ResolvedPart } from "./render-svg";
import type { DistributionStrategy, FrameDefinition, PartAsset, PartSource } from "./types";

/** Legacy 9-slice inputs, mirrored here so the engine has no dependency on the module it replaces. */
export interface NineSliceInsets {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

export type NineSliceTileMode = "stretch" | "tile" | "tile-mirror";

export interface NineSlicePresetInput {
  /** Band thickness (maps to the legacy `frameThickness`). */
  frameThickness: number;
  /** Gap from the poster edge to the outer stroke (maps to the legacy `inset`). */
  inset: number;
  slice: NineSliceInsets;
  sourceSize: { height: number; width: number };
  tileMode?: NineSliceTileMode;
}

type Region = "bl" | "bottom" | "br" | "left" | "right" | "tl" | "top" | "tr";

const CORNER_REGIONS = ["tl", "tr", "br", "bl"] as const;

/** Part id for a region, namespaced so it never collides with author-supplied ids. */
function partId(region: Region): string {
  return `ns-${region}`;
}

/** Source window of a region into the sheet — identical geometry to the legacy `regionViewBox`. */
function regionWindow(region: Region, sourceW: number, sourceH: number, slice: NineSliceInsets): Rect {
  const centerW = Math.max(0, sourceW - slice.left - slice.right);
  const centerH = Math.max(0, sourceH - slice.top - slice.bottom);
  const midX = slice.left + centerW;
  const midY = slice.top + centerH;

  switch (region) {
    case "tl":
      return { x: 0, y: 0, width: slice.left, height: slice.top };
    case "top":
      return { x: slice.left, y: 0, width: centerW, height: slice.top };
    case "tr":
      return { x: midX, y: 0, width: slice.right, height: slice.top };
    case "left":
      return { x: 0, y: slice.top, width: slice.left, height: centerH };
    case "right":
      return { x: midX, y: slice.top, width: slice.right, height: centerH };
    case "bl":
      return { x: 0, y: midY, width: slice.left, height: slice.bottom };
    case "bottom":
      return { x: slice.left, y: midY, width: centerW, height: slice.bottom };
    case "br":
      return { x: midX, y: midY, width: slice.right, height: slice.bottom };
  }
}

function distributionFor(tileMode: NineSliceTileMode): DistributionStrategy {
  if (tileMode === "tile") {
    return { kind: "repeat" };
  }

  if (tileMode === "tile-mirror") {
    return { kind: "mirror" };
  }

  return { kind: "stretch" };
}

const ALL_REGIONS: Region[] = ["tl", "top", "tr", "left", "right", "bl", "bottom", "br"];

/**
 * Express a legacy 9-slice frame as a {@link FrameDefinition}: four corner parts and four edge parts, each a
 * window into the same sheet. Corner dest boxes use the legacy uniform `cornerW × cornerH` (so a frame with
 * asymmetric slice insets lays out pixel-identically to the old builder), and edge thickness matches the
 * abutting corner axis. `deriveBy: "none"` keeps every corner as its own source window rather than a mirror.
 */
export function nineSliceFrameDefinition(input: NineSlicePresetInput, sheet: PartSource): FrameDefinition {
  const { slice, sourceSize, tileMode = "stretch", frameThickness, inset } = input;
  const scale = frameThickness / Math.max(1, slice.top);
  const cornerW = slice.left * scale;
  const cornerH = slice.top * scale;
  const distribution = distributionFor(tileMode);
  const parts: Record<string, PartAsset> = {};

  for (const region of ALL_REGIONS) {
    parts[partId(region)] = {
      id: partId(region),
      source: sheet,
      size: sourceSize,
      sourceWindow: regionWindow(region, sourceSize.width, sourceSize.height, slice),
    };
  }

  return {
    id: "nine-slice",
    parts,
    margin: inset,
    thickness: frameThickness,
    layers: [
      {
        corners: {
          deriveBy: "none",
          overrides: {
            tl: { partId: partId("tl"), size: { width: cornerW, height: cornerH } },
            tr: { partId: partId("tr"), size: { width: cornerW, height: cornerH } },
            br: { partId: partId("br"), size: { width: cornerW, height: cornerH } },
            bl: { partId: partId("bl"), size: { width: cornerW, height: cornerH } },
          },
        },
        edges: {
          top: { partId: partId("top"), thickness: cornerH, distribution },
          bottom: { partId: partId("bottom"), thickness: cornerH, distribution },
          left: { partId: partId("left"), thickness: cornerW, distribution },
          right: { partId: partId("right"), thickness: cornerW, distribution },
        },
      },
    ],
  };
}

/**
 * Build the resolved-parts map for a 9-slice frame: every region shares the same tinted sheet body, so the
 * renderer collapses them to a single `<g>` def and references it through each region's window.
 */
export function nineSliceResolvedParts(
  tintedInnerSheet: string,
  sourceSize: { height: number; width: number },
): Record<string, ResolvedPart> {
  const viewBox: Rect = { x: 0, y: 0, width: sourceSize.width, height: sourceSize.height };
  const out: Record<string, ResolvedPart> = {};

  for (const region of ALL_REGIONS) {
    out[partId(region)] = { inner: tintedInnerSheet, viewBox };
  }

  return out;
}

export { CORNER_REGIONS };
