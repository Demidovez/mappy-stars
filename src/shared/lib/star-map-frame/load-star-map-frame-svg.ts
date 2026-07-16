import { starMapFramePublicPath } from "./catalog";

const svgLoadCache = new Map<string, Promise<null | string>>();

async function fetchStarMapFrameSvg(fileName: string): Promise<null | string> {
  const response = await fetch(starMapFramePublicPath(fileName));

  if (!response.ok) {
    return null;
  }

  return response.text();
}

export function loadStarMapFrameSvg(fileName: string): Promise<null | string> {
  const cached = svgLoadCache.get(fileName);

  if (cached) {
    return cached;
  }

  const promise = fetchStarMapFrameSvg(fileName).then((svg) => {
    if (svg === null) {
      svgLoadCache.delete(fileName);
    }

    return svg;
  });

  svgLoadCache.set(fileName, promise);

  return promise;
}

export function clearStarMapFrameSvgLoadCacheForTests(): void {
  svgLoadCache.clear();
}
