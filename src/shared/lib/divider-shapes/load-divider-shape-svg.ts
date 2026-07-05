import { dividerBuiltinShapePublicPath, findDividerBuiltinShape } from "./catalog";
import { type DividerCustomShapeSource } from "./custom-shape";

const svgLoadCache = new Map<string, Promise<null | string>>();

function svgLoadCacheKey(customShape: DividerCustomShapeSource, userImageUrl: null | string): null | string {
  if (customShape.kind === "builtin") {
    return `builtin:${customShape.builtinId}`;
  }

  if (!userImageUrl) {
    return null;
  }

  return `user:${customShape.userImageId}:${userImageUrl}`;
}

async function fetchDividerShapeSvg(
  customShape: DividerCustomShapeSource,
  userImageUrl: null | string,
): Promise<null | string> {
  if (customShape.kind === "builtin") {
    const shape = findDividerBuiltinShape(customShape.builtinId);

    if (!shape) {
      return null;
    }

    const response = await fetch(dividerBuiltinShapePublicPath(shape.fileName));

    if (!response.ok) {
      return null;
    }

    return response.text();
  }

  if (!userImageUrl) {
    return null;
  }

  const response = await fetch(userImageUrl);

  if (!response.ok) {
    return null;
  }

  return response.text();
}

export function loadDividerShapeSvg(
  customShape: DividerCustomShapeSource,
  userImageUrl: null | string,
): Promise<null | string> {
  const key = svgLoadCacheKey(customShape, userImageUrl);

  if (!key) {
    return Promise.resolve(null);
  }

  const cached = svgLoadCache.get(key);

  if (cached) {
    return cached;
  }

  const promise = fetchDividerShapeSvg(customShape, userImageUrl).then((svg) => {
    if (svg === null) {
      svgLoadCache.delete(key);
    }

    return svg;
  });

  svgLoadCache.set(key, promise);

  return promise;
}

export function clearDividerShapeSvgLoadCacheForTests(): void {
  svgLoadCache.clear();
}
