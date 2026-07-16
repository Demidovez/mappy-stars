import { readFile } from "node:fs/promises";
import path from "node:path";

// Builtin star-map frame assets are static and immutable for the life of a server process —
// mirrors frame-shape-assets.ts (and the client cache in load-star-map-frame-svg.ts).
const svgFileCache = new Map<string, Promise<null | string>>();

async function readStarMapFrameSvgFileUncached(fileName: string): Promise<null | string> {
  const filePath = path.join(process.cwd(), "public/star-map-frames", fileName);

  try {
    return await readFile(filePath, "utf8");
  } catch {
    return null;
  }
}

export function readStarMapFrameSvgFile(fileName: string): Promise<null | string> {
  const cached = svgFileCache.get(fileName);

  if (cached) {
    return cached;
  }

  const promise = readStarMapFrameSvgFileUncached(fileName).then((svg) => {
    if (svg === null) {
      svgFileCache.delete(fileName);
    }

    return svg;
  });

  svgFileCache.set(fileName, promise);

  return promise;
}
