import { hexColorsEqual } from "@/shared/lib/color";

import { type EditorElement, type EditorProject, type PosterBackgroundField } from "../types";

import { coerceDividerElement, coerceImageElement } from "./defaults";

export const CANVAS_FRAME = "canvas-frame";

function isColorConfigKey(key: string): boolean {
  return key === "color" || key.endsWith("Color");
}

function customShapePatchValueEqual(current: unknown, next: unknown): boolean {
  const currentIsObject = typeof current === "object" && current !== null;
  const nextIsObject = typeof next === "object" && next !== null;

  if (!currentIsObject || !nextIsObject) {
    return Object.is(current, next);
  }

  return JSON.stringify(current) === JSON.stringify(next);
}

export function configPatchValueEqual(key: string, current: unknown, next: unknown): boolean {
  if (typeof current === "string" && typeof next === "string" && isColorConfigKey(key)) {
    return hexColorsEqual(current, next);
  }

  if (key === "customShape") {
    return customShapePatchValueEqual(current, next);
  }

  return Object.is(current, next);
}

export function backgroundFieldValueEqual(field: PosterBackgroundField, current: unknown, next: unknown): boolean {
  if (field === "color" && typeof current === "string" && typeof next === "string") {
    return hexColorsEqual(current, next);
  }

  return Object.is(current, next);
}

export function elementPatchIsNoOp(element: EditorElement, patch: Partial<EditorElement>): boolean {
  return Object.entries(patch).every(([key, next]) =>
    Object.is((element as unknown as Record<string, unknown>)[key], next),
  );
}

export function withConfigElements(project: EditorProject, elements: EditorElement[]): EditorProject {
  return {
    ...project,
    config: {
      ...project.config,
      elements,
    },
  };
}

function stripCanvasFrameTransformPatch(patch: Partial<EditorElement>): Partial<EditorElement> {
  const rest = { ...patch };

  delete (rest as { height?: unknown }).height;
  delete (rest as { rotation?: unknown }).rotation;
  delete (rest as { width?: unknown }).width;
  delete (rest as { x?: unknown }).x;
  delete (rest as { y?: unknown }).y;

  return rest;
}

export function patchElementInList(
  elements: EditorElement[],
  elementId: string,
  patch: Partial<EditorElement>,
): EditorElement[] {
  return elements.map((element) => {
    if (element.id !== elementId) {
      return element;
    }

    if (element.type === CANVAS_FRAME) {
      return { ...element, ...stripCanvasFrameTransformPatch(patch) } as EditorElement;
    }

    return { ...element, ...patch } as EditorElement;
  });
}

export function applyConfigPatch(element: EditorElement, patch: Record<string, unknown>): EditorElement {
  const merged = {
    ...element,
    config: {
      ...element.config,
      ...patch,
    },
  } as EditorElement;

  if (merged.type === "divider") {
    return coerceDividerElement(merged);
  }

  if (merged.type === "image") {
    return coerceImageElement(merged);
  }

  return merged;
}
