/**
 * Returns the value shared by every element for the given accessor, or `null`
 * when the selection is empty or the values differ (a "mixed" multi-selection).
 */
export function pickUniform<E, V>(elements: readonly E[], read: (element: E) => V): null | V {
  const first = elements[0];

  if (first === null || first === undefined) {
    return null;
  }

  const v0 = read(first);

  return elements.every((element) => read(element) === v0) ? v0 : null;
}
