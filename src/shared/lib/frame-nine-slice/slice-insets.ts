export interface FrameSliceInsets {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

export const DEFAULT_USER_FRAME_SLICE_RATIO = 0.25;

export function defaultUserFrameSliceInsets(sourceSize: number): FrameSliceInsets {
  const slice = Math.max(1, Math.round(sourceSize * DEFAULT_USER_FRAME_SLICE_RATIO));

  return { top: slice, right: slice, bottom: slice, left: slice };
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
