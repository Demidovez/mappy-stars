import { FRAME_BUILTIN_SHAPES } from "@/shared/lib/frame-nine-slice/catalog";

export const FRAME_BUILTIN_SHAPE_LABEL_BY_ID = Object.fromEntries(
  FRAME_BUILTIN_SHAPES.map((shape) => [shape.id, shape.labelKey]),
) as Record<(typeof FRAME_BUILTIN_SHAPES)[number]["id"], string>;
