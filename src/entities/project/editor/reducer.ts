import {
  type EditorElement,
  type EditorProject,
  type ElementType,
} from "../types";

import { createElement, normalizeElementsOrder } from "./defaults";

export interface EditorState {
  project: EditorProject;
  selectedElementIds: string[];
  isDirty: boolean;
  lastSavedAt: string | null;
}

type EditorAction =
  | { type: "load"; project: EditorProject }
  | { type: "setSelection"; elementIds: string[] }
  | {
      type: "setProjectField";
      field: keyof Pick<
        EditorProject,
        "posterWidth" | "posterHeight" | "backgroundColor"
      >;
      value: string | number | null;
    }
  | { type: "addElement"; elementType: ElementType }
  | { type: "updateElement"; elementId: string; patch: Partial<EditorElement> }
  | { type: "updateConfig"; elementId: string; patch: Record<string, unknown> }
  | { type: "moveElement"; elementId: string; x: number; y: number }
  | { type: "reorderElement"; elementId: string; direction: "up" | "down" }
  | { type: "removeElement"; elementId: string }
  | { type: "removeElements"; elementIds: readonly string[] }
  | { type: "markSaved" }
  | {
      type: "patchProjectMeta";
      patch: Partial<Pick<EditorProject, "name" | "description" | "updatedAt">>;
    };

export function createInitialEditorState(project: EditorProject): EditorState {
  return {
    project,
    selectedElementIds: [],
    isDirty: false,
    lastSavedAt: null,
  };
}

export function editorReducer(
  state: EditorState,
  action: EditorAction,
): EditorState {
  switch (action.type) {
    case "load":
      return createInitialEditorState({
        ...action.project,
        elements: action.project.elements.map((element) => ({
          ...element,
          visible: element.visible !== false,
        })),
      });
    case "setSelection":
      return {
        ...state,
        selectedElementIds: [...action.elementIds],
      };
    case "setProjectField": {
      const nextElements =
        action.field === "backgroundColor" && typeof action.value === "string"
          ? state.project.elements.map((element) =>
              element.type === "star-map"
                ? {
                    ...element,
                    config: {
                      ...element.config,
                      backgroundColor: action.value as string,
                    },
                  }
                : element,
            )
          : state.project.elements;

      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          [action.field]: action.value,
          elements: nextElements,
        },
      };
    }
    case "addElement": {
      const nextElements = normalizeElementsOrder([
        ...state.project.elements,
        createElement(
          action.elementType,
          state.project.elements.length,
          state.project.backgroundColor,
        ),
      ]);
      const newId = nextElements.at(-1)?.id;
      const selectedElementIds =
        newId != null ? [newId] : state.selectedElementIds;

      return {
        ...state,
        selectedElementIds,
        isDirty: true,
        project: {
          ...state.project,
          elements: nextElements,
        },
      };
    }
    case "updateElement":
      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          elements: state.project.elements.map((element) =>
            element.id === action.elementId
              ? ({ ...element, ...action.patch } as EditorElement)
              : element,
          ),
        },
      };
    case "updateConfig":
      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          elements: state.project.elements.map((element) =>
            element.id === action.elementId
              ? ({
                  ...element,
                  config: {
                    ...element.config,
                    ...action.patch,
                  },
                } as EditorElement)
              : element,
          ),
        },
      };
    case "moveElement":
      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          elements: state.project.elements.map((element) =>
            element.id === action.elementId
              ? ({
                  ...element,
                  x: action.x,
                  y: action.y,
                } as EditorElement)
              : element,
          ),
        },
      };
    case "reorderElement": {
      const currentIndex = state.project.elements.findIndex(
        (element) => element.id === action.elementId,
      );

      if (currentIndex < 0) {
        return state;
      }

      const nextIndex =
        action.direction === "up" ? currentIndex - 1 : currentIndex + 1;

      if (nextIndex < 0 || nextIndex >= state.project.elements.length) {
        return state;
      }

      const elements = [...state.project.elements];
      const [moved] = elements.splice(currentIndex, 1);
      elements.splice(nextIndex, 0, moved);

      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          elements: normalizeElementsOrder(elements),
        },
      };
    }
    case "removeElement": {
      const nextElements = normalizeElementsOrder(
        state.project.elements.filter(
          (element) => element.id !== action.elementId,
        ),
      );

      return {
        ...state,
        isDirty: true,
        selectedElementIds: state.selectedElementIds.filter(
          (id) => id !== action.elementId,
        ),
        project: {
          ...state.project,
          elements: nextElements,
        },
      };
    }
    case "removeElements": {
      const removeSet = new Set(action.elementIds);
      const nextElements = normalizeElementsOrder(
        state.project.elements.filter((element) => !removeSet.has(element.id)),
      );
      return {
        ...state,
        isDirty: true,
        selectedElementIds: state.selectedElementIds.filter(
          (id) => !removeSet.has(id),
        ),
        project: {
          ...state.project,
          elements: nextElements,
        },
      };
    }
    case "markSaved":
      return {
        ...state,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
      };
    case "patchProjectMeta":
      return {
        ...state,
        project: {
          ...state.project,
          ...action.patch,
        },
      };
    default:
      return state;
  }
}

export function getSelectedElement(state: EditorState): EditorElement | null {
  const firstId = state.selectedElementIds[0];
  if (firstId == null) {
    return null;
  }
  return (
    state.project.elements.find((element) => element.id === firstId) ?? null
  );
}

export function getSelectedElements(state: EditorState): EditorElement[] {
  const byId = new Map(state.project.elements.map((e) => [e.id, e] as const));
  return state.selectedElementIds
    .map((id) => byId.get(id))
    .filter((e): e is EditorElement => e != null);
}
