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

export type EditorAction =
  | { type: "load"; project: EditorProject }
  | {
      type: "syncProjectFromServer";
      project: EditorProject;
      selectedElementIds: string[];
    }
  | {
      type: "restoreSnapshot";
      project: EditorProject;
      selectedElementIds: string[];
    }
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
  | { type: "duplicateElement"; elementId: string; name: string }
  | { type: "updateElement"; elementId: string; patch: Partial<EditorElement> }
  | { type: "updateConfig"; elementId: string; patch: Record<string, unknown> }
  | { type: "moveElement"; elementId: string; x: number; y: number }
  | {
      type: "moveElements";
      moves: ReadonlyArray<{ elementId: string; x: number; y: number }>;
    }
  | { type: "reorderElement"; elementId: string; direction: "up" | "down" }
  | { type: "removeElement"; elementId: string }
  | { type: "removeElements"; elementIds: readonly string[] }
  | { type: "markSaved" }
  | {
      type: "patchProjectMeta";
      patch: Partial<Pick<EditorProject, "name" | "description" | "updatedAt">>;
    };

function normalizeProjectForState(project: EditorProject): EditorProject {
  return {
    ...project,
    elements: project.elements.map((element) => ({
      ...element,
      visible: element.visible !== false,
    })),
  };
}

export function createInitialEditorState(project: EditorProject): EditorState {
  return {
    project: normalizeProjectForState(project),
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
      return createInitialEditorState(action.project);
    case "syncProjectFromServer": {
      const project = normalizeProjectForState(action.project);
      const idSet = new Set(project.elements.map((e) => e.id));
      const selectedElementIds = action.selectedElementIds.filter((id) =>
        idSet.has(id),
      );
      return {
        ...state,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
        project,
        selectedElementIds,
      };
    }
    case "restoreSnapshot": {
      const project = normalizeProjectForState(action.project);
      const idSet = new Set(project.elements.map((e) => e.id));
      const selectedElementIds = action.selectedElementIds.filter((id) =>
        idSet.has(id),
      );
      return {
        ...state,
        isDirty: true,
        project,
        selectedElementIds,
      };
    }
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
    case "duplicateElement": {
      const index = state.project.elements.findIndex(
        (element) => element.id === action.elementId,
      );
      if (index < 0) {
        return state;
      }
      const source = state.project.elements[index];
      const newId = crypto.randomUUID();
      const nudge = 16;
      const clone = {
        ...source,
        id: newId,
        name: action.name,
        x: source.x + nudge,
        y: source.y + nudge,
        config: structuredClone(source.config),
      } as EditorElement;
      const merged = [
        ...state.project.elements.slice(0, index + 1),
        clone,
        ...state.project.elements.slice(index + 1),
      ];
      const nextElements = normalizeElementsOrder(merged);
      return {
        ...state,
        isDirty: true,
        selectedElementIds: [newId],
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
    case "moveElements": {
      const moveMap = new Map(
        action.moves.map((m) => [m.elementId, m] as const),
      );
      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          elements: state.project.elements.map((element) => {
            const m = moveMap.get(element.id);
            if (!m) {
              return element;
            }
            return {
              ...element,
              x: m.x,
              y: m.y,
            } as EditorElement;
          }),
        },
      };
    }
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
        isDirty: true,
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
