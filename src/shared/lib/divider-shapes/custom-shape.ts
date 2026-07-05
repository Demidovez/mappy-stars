import { DEFAULT_DIVIDER_BUILTIN_SHAPE_ID, findDividerBuiltinShape, isDividerBuiltinShapeId } from "./catalog";

const APPWRITE_ID_RE = /^[a-zA-Z0-9._-]{1,36}$/;

function isValidUserImageId(value: string): boolean {
  return APPWRITE_ID_RE.test(value.trim());
}

export type DividerCustomShapeSource =
  | { builtinId: string; kind: "builtin" }
  | { kind: "user"; userImageId: string; aspectRatio?: number };

export function defaultDividerCustomShapeSource(): DividerCustomShapeSource {
  return { kind: "builtin", builtinId: DEFAULT_DIVIDER_BUILTIN_SHAPE_ID };
}

/** Stable effect/cache key — primitive fields only, never object identity. */
export function dividerCustomShapeSourceKey(customShape: DividerCustomShapeSource): string {
  if (customShape.kind === "builtin") {
    return `builtin:${customShape.builtinId}`;
  }

  const aspectRatio =
    typeof customShape.aspectRatio === "number" &&
    Number.isFinite(customShape.aspectRatio) &&
    customShape.aspectRatio > 0
      ? customShape.aspectRatio
      : "";

  return `user:${customShape.userImageId}:${aspectRatio}`;
}

export function coerceDividerCustomShape(raw: unknown): DividerCustomShapeSource {
  if (!raw || typeof raw !== "object") {
    return defaultDividerCustomShapeSource();
  }

  const source = raw as Record<string, unknown>;

  if (source.kind === "user") {
    const userImageId = typeof source.userImageId === "string" ? source.userImageId.trim() : "";
    const aspectRatioRaw = source.aspectRatio;

    const aspectRatio =
      typeof aspectRatioRaw === "number" && Number.isFinite(aspectRatioRaw) && aspectRatioRaw > 0
        ? aspectRatioRaw
        : undefined;

    if (isValidUserImageId(userImageId)) {
      return aspectRatio ? { aspectRatio, kind: "user", userImageId } : { kind: "user", userImageId };
    }

    return defaultDividerCustomShapeSource();
  }

  const builtinId = typeof source.builtinId === "string" ? source.builtinId.trim() : "";

  if (isDividerBuiltinShapeId(builtinId)) {
    return { kind: "builtin", builtinId };
  }

  return defaultDividerCustomShapeSource();
}

export function dividerCustomShapeAspectRatio(customShape: DividerCustomShapeSource): number {
  if (customShape.kind === "builtin") {
    return findDividerBuiltinShape(customShape.builtinId)?.aspectRatio ?? 2;
  }

  return typeof customShape.aspectRatio === "number" &&
    Number.isFinite(customShape.aspectRatio) &&
    customShape.aspectRatio > 0
    ? customShape.aspectRatio
    : 2;
}

export function dividerHeightForCustomShapeWidth(width: number, customShape: DividerCustomShapeSource): number {
  const aspectRatio = dividerCustomShapeAspectRatio(customShape);

  return Math.max(1, Math.round(width / aspectRatio));
}

export function dividerSizeForCustomShapeWidth(
  width: number,
  customShape: DividerCustomShapeSource,
): { height: number; width: number } {
  const nextW = Math.max(1, Math.round(width));

  return {
    width: nextW,
    height: dividerHeightForCustomShapeWidth(nextW, customShape),
  };
}
