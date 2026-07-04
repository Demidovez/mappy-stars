export function filterDividerBuiltinShapesByLabel<T extends { labelKey: string }>(
  shapes: readonly T[],
  query: string,
  getLabel: (shape: T) => string,
): T[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return [...shapes];
  }

  return shapes.filter((shape) => getLabel(shape).toLowerCase().includes(normalizedQuery));
}
