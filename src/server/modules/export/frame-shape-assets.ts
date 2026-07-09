import { readFile } from "node:fs/promises";
import path from "node:path";

import { findFrameBuiltinShape } from "@/shared/lib/frame-nine-slice/catalog";

export async function readBuiltinFrameShapeSvg(builtinId: string): Promise<null | string> {
  const shape = findFrameBuiltinShape(builtinId);

  if (!shape) {
    return null;
  }

  const filePath = path.join(process.cwd(), "public/frame-shapes", shape.fileName);

  try {
    return await readFile(filePath, "utf8");
  } catch {
    return null;
  }
}
