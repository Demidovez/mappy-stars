import { type EditorElement } from "../types";

import type { EditorState } from "./types";

export function getSelectedElement(state: EditorState): EditorElement | null {
  const firstId = state.selectedElementIds[0];

  if (firstId === undefined) {
    return null;
  }

  return state.project.config.elements.find((element) => element.id === firstId) ?? null;
}

export function getSelectedElements(state: EditorState): EditorElement[] {
  const byId = new Map(state.project.config.elements.map((e) => [e.id, e] as const));

  return state.selectedElementIds.map((id) => byId.get(id)).filter((e): e is EditorElement => e !== undefined);
}
