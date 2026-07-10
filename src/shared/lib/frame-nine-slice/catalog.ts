import type { FrameNineSliceTileMode } from "./build-nine-slice-markup";
import type { FrameSliceInsets } from "./slice-insets";

const TILE_MIRROR: FrameNineSliceTileMode = "tile-mirror";

export const FRAME_BUILTIN_SHAPES = [
  {
    fileName: "ornate-corners-a.svg",
    id: "ornate-corners",
    labelKey: "Ornate corners",
    // Corner flourishes reach ~209 source units and the outline's decorative swells ~280; the slice
    // must fully contain them, otherwise their tails land in the edge bands and get stretched on
    // tall/wide posters. Beyond ~290 the bands are plain straight lines, which stretch invisibly.
    slice: { top: 290, right: 290, bottom: 290, left: 290 },
    sourceSize: { height: 871.07, width: 1154.55 },
    tileMode: "stretch",
  },
  {
    fileName: "floral-corners-a.svg",
    id: "floral-corners",
    labelKey: "Floral corners",
    slice: { top: 41, right: 61, bottom: 41, left: 61 },
    sourceSize: { height: 128.4, width: 189.93 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "sunburst-corners-a.svg",
    id: "sunburst-corners",
    labelKey: "Sunburst corners",
    slice: { top: 42, right: 61, bottom: 42, left: 61 },
    sourceSize: { height: 129.94, width: 191.85 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coil-loop-a.svg",
    id: "coil-loop",
    labelKey: "Coil loop",
    // Regenerated as a continuous prolate-cycloid spring (matches the source slinky) that winds around
    // the corners; tile boundaries fall at the loops' leftmost turning points so it repeats with no
    // overflow and no join. Plain `tile`.
    slice: { top: 52, right: 52, bottom: 52, left: 52 },
    sourceSize: { height: 260, width: 260 },
    tileMode: "tile",
  },
  {
    fileName: "hatched-a.svg",
    id: "hatched",
    labelKey: "Hatched",
    slice: { top: 24, right: 35, bottom: 24, left: 35 },
    sourceSize: { height: 132.21, width: 193.24 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "square-wave-a.svg",
    id: "square-wave",
    labelKey: "Square wave",
    // Regenerated as a seamless dense crenellation (matches the source tooth density); plain `tile`.
    slice: { top: 50, right: 50, bottom: 50, left: 50 },
    sourceSize: { height: 388, width: 388 },
    tileMode: "tile",
  },
  {
    fileName: "arrows-a.svg",
    id: "arrows",
    labelKey: "Arrows",
    slice: { top: 23, right: 34, bottom: 23, left: 34 },
    sourceSize: { height: 129.63, width: 191.13 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-scallops-fine-a.svg",
    id: "scallops-fine",
    labelKey: "Fine scallops",
    slice: { top: 18, right: 18, bottom: 18, left: 18 },
    sourceSize: { height: 261.9, width: 261.9 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-scallops-a.svg",
    id: "scallops",
    labelKey: "Scallops",
    slice: { top: 28, right: 28, bottom: 28, left: 28 },
    sourceSize: { height: 290.68, width: 290.68 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-zigzag-a.svg",
    id: "zigzag",
    labelKey: "Zigzag",
    slice: { top: 30, right: 30, bottom: 30, left: 30 },
    sourceSize: { height: 331.96, width: 331.96 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-wave-dots-a.svg",
    id: "wave-dots",
    labelKey: "Wave & dots",
    slice: { top: 33, right: 33, bottom: 33, left: 33 },
    sourceSize: { height: 384.26, width: 384.26 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-beaded-thin-a.svg",
    id: "beaded-thin",
    labelKey: "Beaded thin line",
    slice: { top: 13, right: 13, bottom: 13, left: 13 },
    sourceSize: { height: 442.29, width: 442.29 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-vine-a.svg",
    id: "vine",
    labelKey: "Vine",
    // Regenerated as a seamless tile (dense small leaves on a continuous stem).
    slice: { top: 50, right: 50, bottom: 50, left: 50 },
    sourceSize: { height: 338, width: 338 },
    tileMode: "tile",
  },
  {
    fileName: "coll-loops-a.svg",
    id: "loops",
    labelKey: "Loops",
    // Regenerated as a seamless tile (dense tall petals on a continuous baseline).
    slice: { top: 56, right: 56, bottom: 56, left: 56 },
    sourceSize: { height: 376, width: 376 },
    tileMode: "tile",
  },
  {
    fileName: "coll-dashed-dots-a.svg",
    id: "dashed-dots",
    labelKey: "Dashed dots",
    slice: { top: 34, right: 34, bottom: 34, left: 34 },
    sourceSize: { height: 613.61, width: 613.61 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-beads-a.svg",
    id: "beads",
    labelKey: "Beads",
    slice: { top: 19, right: 19, bottom: 19, left: 19 },
    sourceSize: { height: 667.39, width: 675.8 },
    tileMode: TILE_MIRROR,
  },
  {
    fileName: "coll-scallops-loops-a.svg",
    id: "scallops-loops",
    labelKey: "Scallop loops",
    slice: { top: 30, right: 30, bottom: 30, left: 30 },
    sourceSize: { height: 707.37, width: 707.37 },
    tileMode: TILE_MIRROR,
  },
] as const;

export type FrameBuiltinShapeId =
  | "arrows"
  | "beaded-thin"
  | "beads"
  | "coil-loop"
  | "dashed-dots"
  | "floral-corners"
  | "hatched"
  | "loops"
  | "ornate-corners"
  | "scallops"
  | "scallops-fine"
  | "scallops-loops"
  | "square-wave"
  | "sunburst-corners"
  | "vine"
  | "wave-dots"
  | "zigzag";

export type FrameBuiltinShape = {
  readonly fileName: string;
  readonly id: FrameBuiltinShapeId;
  readonly labelKey: string;
  readonly slice: FrameSliceInsets;
  readonly sourceSize: { readonly height: number; readonly width: number };
  /** How the edge bands adapt to non-square posters. Defaults to `"stretch"` when omitted. */
  readonly tileMode?: FrameNineSliceTileMode;
};

export function isFrameBuiltinShapeId(value: unknown): value is FrameBuiltinShapeId {
  return typeof value === "string" && FRAME_BUILTIN_SHAPES.some((shape) => shape.id === value);
}

export function findFrameBuiltinShape(id: string): FrameBuiltinShape | undefined {
  for (const shape of FRAME_BUILTIN_SHAPES) {
    if (shape.id === id) {
      return shape;
    }
  }

  return undefined;
}

export function frameBuiltinShapePublicPath(fileName: string): string {
  return `/frame-shapes/${fileName}`;
}

export const DEFAULT_FRAME_BUILTIN_SHAPE_ID: FrameBuiltinShapeId = FRAME_BUILTIN_SHAPES[0].id;
