import { type EditorElement } from "../types";

import { createElement, normalizeElementsOrder } from "./defaults";
import {
  applyConfigPatch,
  CANVAS_FRAME,
  configPatchValueEqual,
  elementPatchIsNoOp,
  patchElementInList,
  withConfigElements,
} from "./patch-utils";

import type { EditorAction, EditorState } from "./types";

export function reduceAddElement(
  state: EditorState,
  action: Extract<EditorAction, { type: "addElement" }>,
): EditorState {
  const { config } = state.project;
  const sameTypeCount = config.elements.filter((element) => element.type === action.elementType).length;

  const element = createElement(
    action.elementType,
    config.elements.length,
    config.background.color,
    config.width,
    config.height,
  );

  const namedElement =
    sameTypeCount === 0
      ? element
      : {
          ...element,
          name: `${element.name} (${sameTypeCount + 1})`,
        };

  const nextElements = normalizeElementsOrder([...config.elements, namedElement]);
  const newId = nextElements.at(-1)?.id;
  const selectedElementIds = newId !== undefined ? [newId] : state.selectedElementIds;

  return {
    ...state,
    selectedElementIds,
    isDirty: true,
    project: withConfigElements(state.project, nextElements),
  };
}

export function reduceDuplicateElement(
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

export function reducePatchElement(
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

export function reduceUpdateConfig(
  state: EditorState,
  action: Extract<EditorAction, { type: "updateConfig" }>,
): EditorState {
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

export function reduceMoveElement(
  state: EditorState,
  action: Extract<EditorAction, { type: "moveElement" }>,
): EditorState {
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

export function reduceMoveElements(
  state: EditorState,
  action: Extract<EditorAction, { type: "moveElements" }>,
): EditorState {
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

export function reduceMoveElementLayerOrder(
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

export function reduceRemoveElement(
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

export function reduceRemoveElements(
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
