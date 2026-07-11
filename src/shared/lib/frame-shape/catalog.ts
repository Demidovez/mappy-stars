/**
 * Id of a builtin decorative frame shape. Kept as `string` (not a fixed union) so new frames can
 * be added to {@link FRAME_SHAPES} without widening a type — validity is checked at runtime by
 * {@link isFrameShapeId} against the catalog.
 */
export type FrameShapeId = string;

/**
 * 9-slice cut lines for a frame asset, in the SVG's own viewBox units.
 *
 * To add a new frame, run these in order:
 * 1. `scripts/normalize-frame-shape.mjs <raw.svg> public/frame-shapes/frame-N.svg` — fixes viewBox,
 *    converts style→attributes.
 * 2. `scripts/crop-frame-shape-margin.mjs public/frame-shapes/frame-N.svg` — trims any whitespace
 *    margin baked into the source art. Skipping this step leaves a visible gap between the poster
 *    edge and the frame at `inset = 0`, because the 9-slice corner window is anchored to the
 *    viewBox edge, not to where the ink starts.
 * 3. `scripts/measure-frame-slice.mjs public/frame-shapes/frame-N.svg` — starting slice values,
 *    computed AFTER cropping (measuring before cropping gives offsets that are wrong by exactly
 *    the trimmed margin).
 * 4. `scripts/strip-frame-shape-cruft.mjs public/frame-shapes/frame-N.svg` — removes dead editor
 *    ids left by Illustrator/Inkscape.
 *
 * Then add an entry to `FRAME_SHAPES` and verify visually on a few poster sizes, nudging the cut
 * lines into whitespace gaps of the ornament if needed.
 */
export type FrameShapeSlice = {
  /** Corner window size, measured inward from each viewBox corner. Also defines the edge band
   *  cross-thickness: top/bottom bands are `corner.y` tall, left/right bands `corner.x` wide. */
  readonly corner: { readonly x: number; readonly y: number };
  /** One ornament repeat along the top/bottom edges: window x ∈ [start, start + length].
   *  Sampled from the top band; the bottom band reuses the same x-window at the bottom y-band. */
  readonly edgeX: { readonly length: number; readonly start: number };
  /** One ornament repeat along the left/right edges: window y ∈ [start, start + length]. */
  readonly edgeY: { readonly length: number; readonly start: number };
};

export type FrameShape = {
  /** Single normalized file in `public/frame-shapes/`; adapts to any poster size via 9-slice. */
  readonly fileName: string;
  readonly id: FrameShapeId;
  readonly label: string;
  readonly slice: FrameShapeSlice;
};

/**
 * Builtin decorative frames served from `public/frame-shapes/`. Rendered with 9-slice: corners
 * keep their designed aspect, edges tile an integer number of repeats — no stretching artifacts
 * at any poster size.
 */
export const FRAME_SHAPES: readonly FrameShape[] = [
  {
    id: "frame-1",
    label: "Ornate Flourish",
    fileName: "frame-1.svg",
    slice: {
      corner: { x: 232, y: 232 },
      edgeX: { start: 344, length: 219 },
      edgeY: { start: 486, length: 219 },
    },
  },
  {
    id: "frame-2",
    label: "Greek Key",
    fileName: "frame-2.svg",
    slice: {
      corner: { x: 78, y: 78 },
      edgeX: { start: 283, length: 176 },
      edgeY: { start: 439, length: 176 },
    },
  },
  {
    id: "frame-3",
    label: "Stepped Corner",
    fileName: "frame-3.svg",
    slice: {
      corner: { x: 75, y: 75 },
      edgeX: { start: 292, length: 181 },
      edgeY: { start: 405, length: 181 },
    },
  },
  {
    id: "frame-4",
    label: "Layered Lines",
    fileName: "frame-4.svg",
    slice: {
      corner: { x: 62, y: 61 },
      edgeX: { start: 292, length: 181 },
      edgeY: { start: 405, length: 181 },
    },
  },
  {
    id: "frame-6",
    label: "Double Line",
    fileName: "frame-6.svg",
    slice: {
      corner: { x: 62, y: 61 },
      edgeX: { start: 292, length: 181 },
      edgeY: { start: 405, length: 181 },
    },
  },
];

export const DEFAULT_FRAME_SHAPE_ID: FrameShapeId = FRAME_SHAPES[0]?.id ?? "";

export function isFrameShapeId(value: unknown): value is FrameShapeId {
  return typeof value === "string" && FRAME_SHAPES.some((shape) => shape.id === value);
}

export function findFrameShape(id: string): FrameShape | undefined {
  return FRAME_SHAPES.find((shape) => shape.id === id);
}

export function frameShapePublicPath(fileName: string): string {
  return `/frame-shapes/${fileName}`;
}
