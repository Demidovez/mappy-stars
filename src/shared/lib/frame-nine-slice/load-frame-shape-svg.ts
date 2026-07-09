import { findFrameBuiltinShape, frameBuiltinShapePublicPath } from "@/shared/lib/frame-nine-slice/catalog";
import { type FrameNineSliceSource } from "@/shared/lib/frame-nine-slice/source";

const svgLoadCache = new Map<string, Promise<null | string>>();

function svgLoadCacheKey(source: FrameNineSliceSource, userImageUrl: null | string): null | string {
  if (source.kind === "builtin") {
    return `builtin:${source.builtinId}`;
  }

  if (!userImageUrl) {
    return null;
  }

  return `user:${source.userImageId}:${userImageUrl}`;
}

async function fetchFrameShapeSvg(source: FrameNineSliceSource, userImageUrl: null | string): Promise<null | string> {
  if (source.kind === "builtin") {
    const shape = findFrameBuiltinShape(source.builtinId);

    if (!shape) {
      return null;
    }

    const response = await fetch(frameBuiltinShapePublicPath(shape.fileName));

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

export function loadFrameShapeSvg(source: FrameNineSliceSource, userImageUrl: null | string): Promise<null | string> {
  const key = svgLoadCacheKey(source, userImageUrl);

  if (!key) {
    return Promise.resolve(null);
  }

  const cached = svgLoadCache.get(key);

  if (cached) {
    return cached;
  }

  const promise = fetchFrameShapeSvg(source, userImageUrl).then((svg) => {
    if (svg === null) {
      svgLoadCache.delete(key);
    }

    return svg;
  });

  svgLoadCache.set(key, promise);

  return promise;
}

export function clearFrameShapeSvgLoadCacheForTests(): void {
  svgLoadCache.clear();
}
