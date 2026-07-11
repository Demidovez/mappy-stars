import { readFile } from "node:fs/promises";
import path from "node:path";

// Builtin frame-shape assets are static and immutable for the life of a server process — mirrors
// the client-side cache in load-frame-shape-svg.ts, since without it a poster with N canvas-frame
// elements sharing one builtin shape re-reads the identical small file N times per export.
const svgFileCache = new Map<string, Promise<null | string>>();

async function readFrameShapeSvgFileUncached(fileName: string): Promise<null | string> {
  const filePath = path.join(process.cwd(), "public/frame-shapes", fileName);

  try {
    return await readFile(filePath, "utf8");
  } catch {
    return null;
  }
}

export function readFrameShapeSvgFile(fileName: string): Promise<null | string> {
  const cached = svgFileCache.get(fileName);

  if (cached) {
    return cached;
  }

  const promise = readFrameShapeSvgFileUncached(fileName).then((svg) => {
    if (svg === null) {
      svgFileCache.delete(fileName);
    }

    return svg;
  });

  svgFileCache.set(fileName, promise);

  return promise;
}
