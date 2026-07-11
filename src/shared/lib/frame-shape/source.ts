import { DEFAULT_FRAME_SHAPE_ID, isFrameShapeId } from "./catalog";

export type FrameShapeSource = {
  builtinId: string;
};

export function defaultFrameShapeSource(): FrameShapeSource {
  return { builtinId: DEFAULT_FRAME_SHAPE_ID };
}

/**
 * Reads `builtinId` off whatever shape the config previously stored. This also absorbs legacy
 * `{ kind: "builtin", builtinId }` and `{ kind: "user", userImageId, slice }` shapes from before
 * the nine-slice engine was removed: the former still round-trips through `builtinId`, the
 * latter has no `builtinId` field and falls back to the default frame.
 */
export function coerceFrameShapeSource(raw: unknown): FrameShapeSource {
  if (raw && typeof raw === "object") {
    const rawBuiltinId = (raw as Record<string, unknown>).builtinId;
    const builtinId = typeof rawBuiltinId === "string" ? rawBuiltinId.trim() : "";

    if (isFrameShapeId(builtinId)) {
      return { builtinId };
    }
  }

  return defaultFrameShapeSource();
}
