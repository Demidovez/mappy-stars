export interface FrameSliceInsets {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/**
 * How the edge bands adapt to non-square posters:
 * - `stretch`     — one band stretched across the edge (best for plain line edges).
 * - `tile`        — the band repeated at natural size (best for a seamless repeat).
 * - `tile-mirror` — repeated, flipping every other tile so adjacent tiles meet the same edge.
 */
export type FrameNineSliceTileMode = "stretch" | "tile" | "tile-mirror";

export const DEFAULT_USER_FRAME_SLICE_RATIO = 0.25;

export function defaultUserFrameSliceInsets(sourceSize: number): FrameSliceInsets {
  const slice = Math.max(1, Math.round(sourceSize * DEFAULT_USER_FRAME_SLICE_RATIO));

  return { top: slice, right: slice, bottom: slice, left: slice };
}

/** Per-dimension default insets so a rectangular upload keeps sensible corner proportions on each axis. */
export function defaultUserFrameSliceInsetsForSize(width: number, height: number): FrameSliceInsets {
  const horizontal = Math.max(1, Math.round(width * DEFAULT_USER_FRAME_SLICE_RATIO));
  const vertical = Math.max(1, Math.round(height * DEFAULT_USER_FRAME_SLICE_RATIO));

  return { top: vertical, right: horizontal, bottom: vertical, left: horizontal };
}

export function coerceFrameSliceInsets(raw: unknown, fallback: FrameSliceInsets): FrameSliceInsets {
  if (!raw || typeof raw !== "object") {
    return fallback;
  }

  const source = raw as Record<string, unknown>;

  function readSide(key: keyof FrameSliceInsets): number {
    const value = source[key];

    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      return fallback[key];
    }

    return Math.round(value);
  }

  return {
    top: readSide("top"),
    right: readSide("right"),
    bottom: readSide("bottom"),
    left: readSide("left"),
  };
}
