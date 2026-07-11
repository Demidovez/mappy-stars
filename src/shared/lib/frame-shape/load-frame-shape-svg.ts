import { frameShapePublicPath } from "./catalog";

const svgLoadCache = new Map<string, Promise<null | string>>();

async function fetchFrameShapeSvg(fileName: string): Promise<null | string> {
  const response = await fetch(frameShapePublicPath(fileName));

  if (!response.ok) {
    return null;
  }

  return response.text();
}

export function loadFrameShapeSvg(fileName: string): Promise<null | string> {
  const cached = svgLoadCache.get(fileName);

  if (cached) {
    return cached;
  }

  const promise = fetchFrameShapeSvg(fileName).then((svg) => {
    if (svg === null) {
      svgLoadCache.delete(fileName);
    }

    return svg;
  });

  svgLoadCache.set(fileName, promise);

  return promise;
}

export function clearFrameShapeSvgLoadCacheForTests(): void {
  svgLoadCache.clear();
}
