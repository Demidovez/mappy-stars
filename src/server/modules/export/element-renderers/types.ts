import type { EditorElement } from "@/entities/project/types";

export type RenderableElement = Omit<EditorElement, "config"> & { config: Record<string, unknown> };

export function asRenderable(element: EditorElement): RenderableElement {
  return element as unknown as RenderableElement;
}
