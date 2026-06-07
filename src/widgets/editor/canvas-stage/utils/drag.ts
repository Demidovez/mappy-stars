import { type EditorElement } from "@/entities/project";

import { CANVAS_FRAME } from "./constants";
import { posterPointInRotatedElementBounds } from "./element-geometry";

function topmostVisibleElementFromIdSet(
  visibleStack: readonly EditorElement[],
  candidateIds: ReadonlySet<string>,
): EditorElement | null {
  let found: EditorElement | null = null;

  for (const el of visibleStack) {
    if (candidateIds.has(el.id)) {
      found = el;
    }
  }

  return found;
}

export function isElementDraggable(elements: readonly EditorElement[], id: string): boolean {
  const el = elements.find((e) => e.id === id);

  return Boolean(el && !el.locked && el.type !== CANVAS_FRAME);
}

/**
 * When overlapping selected layers are clicked, drag the topmost selected one
 * actually under the pointer instead of the raw DOM hit target.
 */
export function resolveDragTargetElement(
  element: EditorElement,
  poster: { x: number; y: number },
  ctx: {
    elements: readonly EditorElement[];
    selectedElementIds: readonly string[];
    sortedElements: readonly EditorElement[];
  },
): EditorElement {
  const hitSelectedIds = new Set<string>();

  for (const id of ctx.selectedElementIds) {
    const el = ctx.elements.find((e) => e.id === id);

    if (!el || el.visible === false || !isElementDraggable(ctx.elements, id)) {
      continue;
    }

    if (posterPointInRotatedElementBounds(poster.x, poster.y, el)) {
      hitSelectedIds.add(id);
    }
  }

  if (hitSelectedIds.size === 0) {
    return element;
  }

  const topmost = topmostVisibleElementFromIdSet(ctx.sortedElements, hitSelectedIds);

  return topmost && topmost.id !== element.id ? topmost : element;
}

/** Computes the layer ids to move and applies the resulting selection change. */
export function computeDragMemberIds(
  element: EditorElement,
  dragTargetElement: EditorElement,
  additive: boolean,
  selectedElementIds: readonly string[],
  elements: readonly EditorElement[],
  onSelect: (elementId: string, additive: boolean) => void,
): string[] {
  const draggable = (id: string) => isElementDraggable(elements, id);

  if (additive) {
    const nextSel = new Set(selectedElementIds);

    if (nextSel.has(element.id)) {
      nextSel.delete(element.id);
    } else {
      nextSel.add(element.id);
    }

    onSelect(element.id, true);

    return [...nextSel].filter(draggable);
  }

  if (selectedElementIds.includes(dragTargetElement.id) && selectedElementIds.length > 1) {
    return selectedElementIds.filter(draggable);
  }

  if (!selectedElementIds.includes(dragTargetElement.id)) {
    onSelect(dragTargetElement.id, false);
  }

  return [dragTargetElement.id].filter(draggable);
}

export function collectInitialPositions(
  memberIds: readonly string[],
  elements: readonly EditorElement[],
): Record<string, { x: number; y: number }> {
  const initialPositions: Record<string, { x: number; y: number }> = {};

  for (const id of memberIds) {
    const el = elements.find((e) => e.id === id);

    if (el) {
      initialPositions[id] = { x: el.x, y: el.y };
    }
  }

  return initialPositions;
}
