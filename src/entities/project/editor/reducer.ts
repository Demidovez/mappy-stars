import {
  type EditorElement,
  type EditorProject,
  type ElementType,
} from "../types";

import { createElement, normalizeElementsOrder } from "./defaults";

export interface EditorState {
  project: EditorProject;
  selectedElementId: string | null;
  isDirty: boolean;
  lastSavedAt: string | null;
}

type EditorAction =
  | { type: "load"; project: EditorProject }
  | { type: "select"; elementId: string | null }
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
  | { type: "markSaved" }
  | {
      type: "patchProjectMeta";
      patch: Partial<Pick<EditorProject, "name" | "description" | "updatedAt">>;
    };

export function createInitialEditorState(project: EditorProject): EditorState {
  return {
    project,
    selectedElementId: null,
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
    case "select":
      return {
        ...state,
        selectedElementId: action.elementId,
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
      const selectedElementId =
        nextElements.at(-1)?.id ?? state.selectedElementId;

      return {
        ...state,
        selectedElementId,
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
        selectedElementId:
          state.selectedElementId === action.elementId
            ? null
            : state.selectedElementId,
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
  return (
    state.project.elements.find(
      (element) => element.id === state.selectedElementId,
    ) ?? null
  );
}
