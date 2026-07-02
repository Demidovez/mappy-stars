import { readFile } from "node:fs/promises";
import path from "node:path";

import { findDividerBuiltinShape } from "@/shared/lib/divider-shapes/catalog";

export async function readBuiltinDividerShapeSvg(builtinId: string): Promise<null | string> {
  const shape = findDividerBuiltinShape(builtinId);

  if (!shape) {
    return null;
  }

  const filePath = path.join(process.cwd(), "public/divider-shapes", shape.fileName);

  try {
    return await readFile(filePath, "utf8");
  } catch {
    return null;
  }
}
