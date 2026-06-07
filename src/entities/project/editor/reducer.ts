import { defaultPosterBackgroundFields } from "@/shared/lib/poster-background";

import {
  type EditorElement,
  type EditorProject,
  type ElementType,
  type DividerElement,
} from "../types";

import {
  coerceDividerElement,
  coerceImageElement,
  createElement,
  normalizeElementsOrder,
  syncCanvasFrameLayout,
  syncElementsForPosterSizeChange,
} from "./defaults";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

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
        | "posterWidth"
        | "posterHeight"
        | "backgroundColor"
        | "posterBackgroundUserImageId"
        | "posterBackgroundObjectFit"
        | "posterBackgroundObjectPosition"
        | "posterBackgroundImageVisible"
      >;
      value: string | number | null | boolean;
    }
  | {
      type: "setPosterCanvasSize";
      posterWidth: number;
      posterHeight: number;
    }
  | { type: "addElement"; elementType: ElementType; locale: Locale }
  | { type: "duplicateElement"; elementId: string; name: string }
  | { type: "updateElement"; elementId: string; patch: Partial<EditorElement> }
  /**
   * Live layout resize (e.g. star-map handle) — same merge semantics as {@link updateElement},
   * but dispatched on every pointermove without history snapshots (gesture uses move start snapshot).
   */
  | { type: "resizeElement"; elementId: string; patch: Partial<EditorElement> }
  | { type: "updateConfig"; elementId: string; patch: Record<string, unknown> }
  | { type: "moveElement"; elementId: string; x: number; y: number }
  | {
      type: "moveElements";
      moves: ReadonlyArray<{ elementId: string; x: number; y: number }>;
    }
  | { type: "moveElementLayerOrder"; activeIndex: number; overIndex: number }
  | { type: "removeElement"; elementId: string }
  | { type: "removeElements"; elementIds: readonly string[] }
  | { type: "markSaved" }
  | {
      type: "patchProjectMeta";
      patch: Partial<Pick<EditorProject, "name" | "description" | "updatedAt">>;
    };

function normalizeProjectForState(project: EditorProject): EditorProject {
  const synced = syncCanvasFrameLayout(
    project.posterWidth,
    project.posterHeight,
    project.elements,
  );

  const posterBgDefaults = defaultPosterBackgroundFields();

  return {
    ...project,
    posterBackgroundUserImageId:
      project.posterBackgroundUserImageId ??
      posterBgDefaults.posterBackgroundUserImageId,
    posterBackgroundObjectFit:
      project.posterBackgroundObjectFit ??
      posterBgDefaults.posterBackgroundObjectFit,
    posterBackgroundObjectPosition:
      project.posterBackgroundObjectPosition ??
      posterBgDefaults.posterBackgroundObjectPosition,
    posterBackgroundImageVisible:
      project.posterBackgroundImageVisible !== false,
    elements: synced.map((element) => {
      const next = {
        ...element,
        visible: element.visible !== false,
      };

      if (next.type === "divider") {
        return coerceDividerElement(next as DividerElement);
      }

      if (next.type === "image") {
        return coerceImageElement(next);
      }

      return next;
    }),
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
      const nextProject = {
        ...state.project,
        [action.field]: action.value,
      };

      const elementsSynced = syncElementsForPosterSizeChange(
        state.project.posterWidth,
        state.project.posterHeight,
        nextProject.posterWidth,
        nextProject.posterHeight,
        nextProject.elements,
      );

      return {
        ...state,
        isDirty: true,
        project: {
          ...nextProject,
          elements: elementsSynced,
        },
      };
    }

    case "setPosterCanvasSize": {
      const nextW = Math.round(action.posterWidth);
      const nextH = Math.round(action.posterHeight);

      if (
        !Number.isFinite(nextW) ||
        !Number.isFinite(nextH) ||
        nextW <= 0 ||
        nextH <= 0
      ) {
        return state;
      }

      const elementsSynced = syncElementsForPosterSizeChange(
        state.project.posterWidth,
        state.project.posterHeight,
        nextW,
        nextH,
        state.project.elements,
      );

      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          posterWidth: nextW,
          posterHeight: nextH,
          elements: elementsSynced,
        },
      };
    }

    case "addElement": {
      const nextElements = normalizeElementsOrder([
        ...state.project.elements,
        createElement(
          action.elementType,
          state.project.elements.length,
          action.locale,
          state.project.backgroundColor,
          state.project.posterWidth,
          state.project.posterHeight,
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

      const clone =
        source.type === "canvas-frame"
          ? ({
              ...source,
              id: newId,
              name: action.name,
              x: 0,
              y: 0,
              width: state.project.posterWidth,
              height: state.project.posterHeight,
              rotation: 0,
              config: structuredClone(source.config),
            } as EditorElement)
          : ({
              ...source,
              id: newId,
              name: action.name,
              x: source.x + nudge,
              y: source.y + nudge,
              config: structuredClone(source.config),
            } as EditorElement);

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
          elements: state.project.elements.map((element) => {
            if (element.id !== action.elementId) {
              return element;
            }

            if (element.type === "canvas-frame") {
              const rest = { ...action.patch };

              delete (rest as { x?: unknown }).x;
              delete (rest as { y?: unknown }).y;
              delete (rest as { width?: unknown }).width;
              delete (rest as { height?: unknown }).height;
              delete (rest as { rotation?: unknown }).rotation;

              return { ...element, ...rest } as EditorElement;
            }

            return { ...element, ...action.patch } as EditorElement;
          }),
        },
      };
    case "resizeElement":
      return {
        ...state,
        isDirty: true,
        project: {
          ...state.project,
          elements: state.project.elements.map((element) => {
            if (element.id !== action.elementId) {
              return element;
            }

            if (element.type === "canvas-frame") {
              const rest = { ...action.patch };

              delete (rest as { x?: unknown }).x;
              delete (rest as { y?: unknown }).y;
              delete (rest as { width?: unknown }).width;
              delete (rest as { height?: unknown }).height;
              delete (rest as { rotation?: unknown }).rotation;

              return { ...element, ...rest } as EditorElement;
            }

            return { ...element, ...action.patch } as EditorElement;
          }),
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
          elements: state.project.elements.map((element) => {
            if (element.id !== action.elementId) {
              return element;
            }

            if (element.type === "canvas-frame") {
              return element;
            }

            return {
              ...element,
              x: action.x,
              y: action.y,
            } as EditorElement;
          }),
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

            if (element.type === "canvas-frame") {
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

    case "moveElementLayerOrder": {
      const { activeIndex, overIndex } = action;
      const len = state.project.elements.length;

      if (
        activeIndex === overIndex ||
        activeIndex < 0 ||
        overIndex < 0 ||
        activeIndex >= len ||
        overIndex >= len
      ) {
        return state;
      }

      const elements = [...state.project.elements];
      const [moved] = elements.splice(activeIndex, 1);

      elements.splice(overIndex, 0, moved);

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
