import { hexColorsEqual } from "@/shared/lib/color";
import { type PosterSizePresetId } from "@/shared/lib/export-credit-pricing";

import { type EditorElement, type EditorProject, type ElementType, type PosterBackgroundField } from "../types";

import {
  coerceDividerElement,
  coerceImageElement,
  createElement,
  normalizeElementsOrder,
  syncCanvasFrameLayout,
  syncElementsForPosterSizeChange,
} from "./defaults";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

const CANVAS_FRAME = "canvas-frame";

function isColorConfigKey(key: string): boolean {
  return key === "color" || key.endsWith("Color");
}

function configPatchValueEqual(key: string, current: unknown, next: unknown): boolean {
  if (typeof current === "string" && typeof next === "string" && isColorConfigKey(key)) {
    return hexColorsEqual(current, next);
  }

  return Object.is(current, next);
}

function backgroundFieldValueEqual(field: PosterBackgroundField, current: unknown, next: unknown): boolean {
  if (field === "color" && typeof current === "string" && typeof next === "string") {
    return hexColorsEqual(current, next);
  }

  return Object.is(current, next);
}

function elementPatchIsNoOp(element: EditorElement, patch: Partial<EditorElement>): boolean {
  return Object.entries(patch).every(([key, next]) =>
    Object.is((element as unknown as Record<string, unknown>)[key], next),
  );
}

function withConfigElements(project: EditorProject, elements: EditorElement[]): EditorProject {
  return {
    ...project,
    config: {
      ...project.config,
      elements,
    },
  };
}

export interface EditorState {
  isDirty: boolean;
  lastSavedAt: null | string;
  project: EditorProject;
  selectedElementIds: string[];
}

export type EditorAction =
  | { activeIndex: number; overIndex: number; type: "moveElementLayerOrder" }
  | { elementId: string; name: string; type: "duplicateElement" }
  | { elementId: string; patch: Partial<EditorElement>; type: "resizeElement" }
  | { elementId: string; patch: Partial<EditorElement>; type: "updateElement" }
  | { elementId: string; patch: Record<string, unknown>; type: "updateConfig" }
  | { elementId: string; type: "moveElement"; x: number; y: number }
  | { elementId: string; type: "removeElement" }
  | { elementIds: readonly string[]; type: "removeElements" }
  | { elementIds: string[]; type: "setSelection" }
  | { elementType: ElementType; locale: Locale; type: "addElement" }
  | {
      field: PosterBackgroundField;
      type: "setBackgroundField";
      value: boolean | null | number | string;
    }
  | {
      height: number;
      type: "setCanvasSize";
      width: number;
      posterSizePresetId?: PosterSizePresetId;
    }
  | {
      moves: ReadonlyArray<{ elementId: string; x: number; y: number }>;
      type: "moveElements";
    }
  | {
      patch: Partial<Pick<EditorProject, "name" | "updatedAt">>;
      type: "patchProjectMeta";
    }
  | {
      project: EditorProject;
      selectedElementIds: string[];
      type: "restoreSnapshot";
    }
  | {
      project: EditorProject;
      selectedElementIds: string[];
      type: "syncProjectFromServer";
    }
  | { project: EditorProject; type: "load" }
  | { type: "markSaved" };

function normalizeProjectForState(project: EditorProject): EditorProject {
  const { width, height, background } = project.config;
  const synced = syncCanvasFrameLayout(width, height, project.config.elements);

  return {
    ...project,
    config: {
      ...project.config,
      version: 1,
      background: {
        ...background,
        imageVisible: background.imageVisible !== false,
      },
      elements: synced.map((element) => {
        const next = {
          ...element,
          visible: element.visible !== false,
        };

        if (next.type === "divider") {
          return coerceDividerElement(next);
        }

        if (next.type === "image") {
          return coerceImageElement(next);
        }

        return next;
      }),
    },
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

function filterSelectedIdsToProjectElements(project: EditorProject, selectedElementIds: string[]): string[] {
  const idSet = new Set(project.config.elements.map((e) => e.id));

  return selectedElementIds.filter((id) => idSet.has(id));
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

function patchElementInList(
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

function reduceSyncProjectFromServer(
  state: EditorState,
  action: Extract<EditorAction, { type: "syncProjectFromServer" }>,
): EditorState {
  const project = normalizeProjectForState(action.project);

  return {
    ...state,
    isDirty: false,
    lastSavedAt: new Date().toISOString(),
    project,
    selectedElementIds: filterSelectedIdsToProjectElements(project, action.selectedElementIds),
  };
}

function reduceRestoreSnapshot(
  state: EditorState,
  action: Extract<EditorAction, { type: "restoreSnapshot" }>,
): EditorState {
  const project = normalizeProjectForState(action.project);

  return {
    ...state,
    isDirty: true,
    project,
    selectedElementIds: filterSelectedIdsToProjectElements(project, action.selectedElementIds),
  };
}

function reduceSetBackgroundField(
  state: EditorState,
  action: Extract<EditorAction, { type: "setBackgroundField" }>,
): EditorState {
  const { field, value } = action;
  const current = state.project.config.background[field];

  if (backgroundFieldValueEqual(field, current, value)) {
    return state;
  }

  return {
    ...state,
    isDirty: true,
    project: {
      ...state.project,
      config: {
        ...state.project.config,
        background: {
          ...state.project.config.background,
          [field]: value,
        },
      },
    },
  };
}

function reduceSetCanvasSize(
  state: EditorState,
  action: Extract<EditorAction, { type: "setCanvasSize" }>,
): EditorState {
  const nextW = Math.round(action.width);
  const nextH = Math.round(action.height);

  if (!Number.isFinite(nextW) || !Number.isFinite(nextH) || nextW <= 0 || nextH <= 0) {
    return state;
  }

  const { width, height } = state.project.config;
  const nextPresetId = action.posterSizePresetId ?? state.project.config.posterSizePresetId;

  if (nextW === width && nextH === height && nextPresetId === state.project.config.posterSizePresetId) {
    return state;
  }

  const elementsSynced = syncElementsForPosterSizeChange(width, height, nextW, nextH, state.project.config.elements);

  return {
    ...state,
    isDirty: true,
    project: {
      ...state.project,
      config: {
        ...state.project.config,
        width: nextW,
        height: nextH,
        posterSizePresetId: nextPresetId,
        elements: elementsSynced,
      },
    },
  };
}

function reduceAddElement(state: EditorState, action: Extract<EditorAction, { type: "addElement" }>): EditorState {
  const { config } = state.project;

  const nextElements = normalizeElementsOrder([
    ...config.elements,
    createElement(
      action.elementType,
      config.elements.length,
      action.locale,
      config.background.color,
      config.width,
      config.height,
    ),
  ]);

  const newId = nextElements.at(-1)?.id;
  const selectedElementIds = newId !== undefined ? [newId] : state.selectedElementIds;

  return {
    ...state,
    selectedElementIds,
    isDirty: true,
    project: withConfigElements(state.project, nextElements),
  };
}

function reduceDuplicateElement(
  state: EditorState,
  action: Extract<EditorAction, { type: "duplicateElement" }>,
): EditorState {
  const index = state.project.config.elements.findIndex((element) => element.id === action.elementId);

  if (index < 0) {
    return state;
  }

  const source = state.project.config.elements[index];

  if (source === undefined) {
    return state;
  }

  const newId = crypto.randomUUID();
  const nudge = 16;
  const { width, height } = state.project.config;

  const clone =
    source.type === CANVAS_FRAME
      ? ({
          ...source,
          id: newId,
          name: action.name,
          x: 0,
          y: 0,
          width,
          height,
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
    ...state.project.config.elements.slice(0, index + 1),
    clone,
    ...state.project.config.elements.slice(index + 1),
  ];

  const nextElements = normalizeElementsOrder(merged);

  return {
    ...state,
    isDirty: true,
    selectedElementIds: [newId],
    project: withConfigElements(state.project, nextElements),
  };
}

function reducePatchElement(
  state: EditorState,
  action: Extract<EditorAction, { type: "resizeElement" | "updateElement" }>,
): EditorState {
  const element = state.project.config.elements.find((e) => e.id === action.elementId);

  if (!element || elementPatchIsNoOp(element, action.patch)) {
    return state;
  }

  return {
    ...state,
    isDirty: true,
    project: withConfigElements(
      state.project,
      patchElementInList(state.project.config.elements, action.elementId, action.patch),
    ),
  };
}

function applyConfigPatch(element: EditorElement, patch: Record<string, unknown>): EditorElement {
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

function reduceUpdateConfig(state: EditorState, action: Extract<EditorAction, { type: "updateConfig" }>): EditorState {
  const element = state.project.config.elements.find((e) => e.id === action.elementId);

  if (!element) {
    return state;
  }

  const patchEntries = Object.entries(action.patch);

  if (
    patchEntries.length > 0 &&
    patchEntries.every(([key, next]) =>
      configPatchValueEqual(key, (element.config as unknown as Record<string, unknown>)[key], next),
    )
  ) {
    return state;
  }

  return {
    ...state,
    isDirty: true,
    project: withConfigElements(
      state.project,
      state.project.config.elements.map((element) =>
        element.id === action.elementId ? applyConfigPatch(element, action.patch) : element,
      ),
    ),
  };
}

function reduceMoveElement(state: EditorState, action: Extract<EditorAction, { type: "moveElement" }>): EditorState {
  const element = state.project.config.elements.find((e) => e.id === action.elementId);

  if (!element || element.type === CANVAS_FRAME || (element.x === action.x && element.y === action.y)) {
    return state;
  }

  return {
    ...state,
    isDirty: true,
    project: withConfigElements(
      state.project,
      patchElementInList(state.project.config.elements, action.elementId, {
        x: action.x,
        y: action.y,
      }),
    ),
  };
}

function reduceMoveElements(state: EditorState, action: Extract<EditorAction, { type: "moveElements" }>): EditorState {
  const moveMap = new Map(action.moves.map((m) => [m.elementId, m] as const));

  const hasPositionChange = state.project.config.elements.some((element) => {
    const m = moveMap.get(element.id);

    if (!m || element.type === CANVAS_FRAME) {
      return false;
    }

    return element.x !== m.x || element.y !== m.y;
  });

  if (!hasPositionChange) {
    return state;
  }

  return {
    ...state,
    isDirty: true,
    project: withConfigElements(
      state.project,
      state.project.config.elements.map((element) => {
        const m = moveMap.get(element.id);

        if (!m || element.type === CANVAS_FRAME) {
          return element;
        }

        return {
          ...element,
          x: m.x,
          y: m.y,
        };
      }),
    ),
  };
}

function reduceMoveElementLayerOrder(
  state: EditorState,
  action: Extract<EditorAction, { type: "moveElementLayerOrder" }>,
): EditorState {
  const { activeIndex, overIndex } = action;
  const len = state.project.config.elements.length;
  const isSameIndex = activeIndex === overIndex;
  const isOutOfLowerBounds = activeIndex < 0 || overIndex < 0;
  const isOutOfUpperBounds = activeIndex >= len || overIndex >= len;

  if (isSameIndex || isOutOfLowerBounds || isOutOfUpperBounds) {
    return state;
  }

  const elements = [...state.project.config.elements];
  const [moved] = elements.splice(activeIndex, 1);

  if (moved === undefined) {
    return state;
  }

  elements.splice(overIndex, 0, moved);

  return {
    ...state,
    isDirty: true,
    project: withConfigElements(state.project, normalizeElementsOrder(elements)),
  };
}

function reduceRemoveElement(
  state: EditorState,
  action: Extract<EditorAction, { type: "removeElement" }>,
): EditorState {
  const nextElements = normalizeElementsOrder(
    state.project.config.elements.filter((element) => element.id !== action.elementId),
  );

  return {
    ...state,
    isDirty: true,
    selectedElementIds: state.selectedElementIds.filter((id) => id !== action.elementId),
    project: withConfigElements(state.project, nextElements),
  };
}

function reduceRemoveElements(
  state: EditorState,
  action: Extract<EditorAction, { type: "removeElements" }>,
): EditorState {
  const removeSet = new Set(action.elementIds);

  const nextElements = normalizeElementsOrder(
    state.project.config.elements.filter((element) => !removeSet.has(element.id)),
  );

  return {
    ...state,
    isDirty: true,
    selectedElementIds: state.selectedElementIds.filter((id) => !removeSet.has(id)),
    project: withConfigElements(state.project, nextElements),
  };
}

function reducePatchProjectMeta(
  state: EditorState,
  action: Extract<EditorAction, { type: "patchProjectMeta" }>,
): EditorState {
  const patchEntries = Object.entries(action.patch);

  if (
    patchEntries.length > 0 &&
    patchEntries.every(([key, next]) => Object.is((state.project as unknown as Record<string, unknown>)[key], next))
  ) {
    return state;
  }

  return {
    ...state,
    isDirty: true,
    project: {
      ...state.project,
      ...action.patch,
    },
  };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "load":
      return createInitialEditorState(action.project);

    case "syncProjectFromServer":
      return reduceSyncProjectFromServer(state, action);

    case "restoreSnapshot":
      return reduceRestoreSnapshot(state, action);

    case "setSelection":
      return {
        ...state,
        selectedElementIds: [...action.elementIds],
      };

    case "setBackgroundField":
      return reduceSetBackgroundField(state, action);

    case "setCanvasSize":
      return reduceSetCanvasSize(state, action);

    case "addElement":
      return reduceAddElement(state, action);

    case "duplicateElement":
      return reduceDuplicateElement(state, action);

    case "updateElement":
    case "resizeElement":
      return reducePatchElement(state, action);

    case "updateConfig":
      return reduceUpdateConfig(state, action);

    case "moveElement":
      return reduceMoveElement(state, action);

    case "moveElements":
      return reduceMoveElements(state, action);

    case "moveElementLayerOrder":
      return reduceMoveElementLayerOrder(state, action);

    case "removeElement":
      return reduceRemoveElement(state, action);

    case "removeElements":
      return reduceRemoveElements(state, action);

    case "markSaved":
      return {
        ...state,
        isDirty: false,
        lastSavedAt: new Date().toISOString(),
      };

    case "patchProjectMeta":
      return reducePatchProjectMeta(state, action);

    default:
      return state;
  }
}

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
