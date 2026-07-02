import { DEFAULT_DIVIDER_BUILTIN_SHAPE_ID, findDividerBuiltinShape, isDividerBuiltinShapeId } from "./catalog";

const APPWRITE_ID_RE = /^[a-zA-Z0-9._-]{1,36}$/;

function isValidUserImageId(value: string): boolean {
  return APPWRITE_ID_RE.test(value.trim());
}

export type DividerCustomShapeSource = { builtinId: string; kind: "builtin" } | { kind: "user"; userImageId: string };

export function defaultDividerCustomShapeSource(): DividerCustomShapeSource {
  return { kind: "builtin", builtinId: DEFAULT_DIVIDER_BUILTIN_SHAPE_ID };
}

export function coerceDividerCustomShape(raw: unknown): DividerCustomShapeSource {
  if (!raw || typeof raw !== "object") {
    return defaultDividerCustomShapeSource();
  }

  const source = raw as Record<string, unknown>;

  if (source.kind === "user") {
    const userImageId = typeof source.userImageId === "string" ? source.userImageId.trim() : "";

    if (isValidUserImageId(userImageId)) {
      return { kind: "user", userImageId };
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

  return 2;
}

export function dividerHeightForCustomShapeWidth(width: number, customShape: DividerCustomShapeSource): number {
  const aspectRatio = dividerCustomShapeAspectRatio(customShape);

  return Math.max(1, Math.round(width / aspectRatio));
}
