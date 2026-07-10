import type { FrameNineSliceTileMode, FrameSliceInsets } from "./slice-insets";

/**
 * Id of a builtin decorative frame. Kept as `string` (not a fixed union) so new frames can be added to
 * {@link FRAME_BUILTIN_SHAPES} without widening a type — validity is checked at runtime by
 * {@link isFrameBuiltinShapeId} against the catalog.
 */
export type FrameBuiltinShapeId = string;

export type FrameBuiltinShape = {
  readonly fileName: string;
  readonly id: FrameBuiltinShapeId;
  readonly labelKey: string;
  readonly slice: FrameSliceInsets;
  readonly sourceSize: { readonly height: number; readonly width: number };
  /** How the edge bands adapt to non-square posters. Defaults to `"stretch"` when omitted. */
  readonly tileMode?: FrameNineSliceTileMode;
};

/**
 * Builtin decorative frames served from `public/frame-shapes/`. Currently empty — the previous stock set
 * was removed pending a new one. To add a frame: drop its SVG into `public/frame-shapes/` (see
 * `docs/frame-shapes.md` for the authoring contract) and append an entry here with `slice`/`sourceSize`/
 * `tileMode`. The picker, server export, and client preview all read this list, so no other wiring is needed.
 */
export const FRAME_BUILTIN_SHAPES: readonly FrameBuiltinShape[] = [];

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

/** First catalog entry when present; empty while the catalog has no builtins (renders a placeholder). */
export const DEFAULT_FRAME_BUILTIN_SHAPE_ID: FrameBuiltinShapeId = FRAME_BUILTIN_SHAPES[0]?.id ?? "";
