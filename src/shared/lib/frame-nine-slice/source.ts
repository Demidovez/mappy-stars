import { type FrameNineSliceTileMode } from "./build-nine-slice-markup";
import { DEFAULT_FRAME_BUILTIN_SHAPE_ID, findFrameBuiltinShape, isFrameBuiltinShapeId } from "./catalog";
import { coerceFrameSliceInsets, defaultUserFrameSliceInsets, type FrameSliceInsets } from "./slice-insets";

const APPWRITE_ID_RE = /^[a-zA-Z0-9._-]{1,36}$/;

function isValidUserImageId(value: string): boolean {
  return APPWRITE_ID_RE.test(value.trim());
}

export type FrameNineSliceSource =
  | { builtinId: string; kind: "builtin" }
  | { kind: "user"; slice: FrameSliceInsets; userImageId: string };

export function defaultFrameNineSliceSource(): FrameNineSliceSource {
  return { kind: "builtin", builtinId: DEFAULT_FRAME_BUILTIN_SHAPE_ID };
}

export function frameNineSliceSourceKey(source: FrameNineSliceSource): string {
  if (source.kind === "builtin") {
    return `builtin:${source.builtinId}`;
  }

  const { top, right, bottom, left } = source.slice;

  return `user:${source.userImageId}:${top}:${right}:${bottom}:${left}`;
}

export function coerceFrameNineSliceSource(raw: unknown): FrameNineSliceSource {
  if (!raw || typeof raw !== "object") {
    return defaultFrameNineSliceSource();
  }

  const value = raw as Record<string, unknown>;

  if (value.kind === "user") {
    const userImageId = typeof value.userImageId === "string" ? value.userImageId.trim() : "";
    const fallbackSlice = defaultUserFrameSliceInsets(400);

    if (isValidUserImageId(userImageId)) {
      return {
        kind: "user",
        userImageId,
        slice: coerceFrameSliceInsets(value.slice, fallbackSlice),
      };
    }

    return defaultFrameNineSliceSource();
  }

  const builtinId = typeof value.builtinId === "string" ? value.builtinId.trim() : "";

  if (isFrameBuiltinShapeId(builtinId)) {
    return { kind: "builtin", builtinId };
  }

  return defaultFrameNineSliceSource();
}

export function resolveFrameNineSliceSlice(source: FrameNineSliceSource): FrameSliceInsets {
  if (source.kind === "builtin") {
    return findFrameBuiltinShape(source.builtinId)?.slice ?? defaultUserFrameSliceInsets(400);
  }

  return source.slice;
}

export function resolveFrameNineSliceSourceSize(source: FrameNineSliceSource): { height: number; width: number } {
  if (source.kind === "builtin") {
    const shape = findFrameBuiltinShape(source.builtinId);

    return shape?.sourceSize ?? { height: 400, width: 400 };
  }

  const slice = source.slice;
  const side = Math.max(slice.top, slice.right, slice.bottom, slice.left);

  return { height: side * 4, width: side * 4 };
}

export function resolveFrameNineSliceTileMode(source: FrameNineSliceSource): FrameNineSliceTileMode {
  if (source.kind === "builtin") {
    return findFrameBuiltinShape(source.builtinId)?.tileMode ?? "stretch";
  }

  return "stretch";
}
