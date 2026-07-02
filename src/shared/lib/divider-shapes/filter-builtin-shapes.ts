import { type DIVIDER_BUILTIN_SHAPES } from "./catalog";

type DividerBuiltinShape = (typeof DIVIDER_BUILTIN_SHAPES)[number];

export function filterDividerBuiltinShapesByLabel(
  shapes: readonly DividerBuiltinShape[],
  query: string,
  getLabel: (shape: DividerBuiltinShape) => string,
): DividerBuiltinShape[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return [...shapes];
  }

  return shapes.filter((shape) => getLabel(shape).toLowerCase().includes(normalizedQuery));
}
