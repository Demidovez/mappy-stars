import { syncElementsForPosterSizeChange } from "./defaults";
import { filterSelectedIdsToProjectElements, normalizeProjectForState } from "./normalize-project";
import { backgroundFieldValueEqual } from "./patch-utils";

import type { EditorAction, EditorState } from "./types";

export function reduceSyncProjectFromServer(
  state: EditorState,
  action: Extract<EditorAction, { type: "syncProjectFromServer" }>,
): EditorState {
  const project = normalizeProjectForState(action.project);

  return {
    ...state,
    isDirty: false,
    lastSavedAt: new Date().toISOString(),
    project,
    selectedElementIds: filterSelectedIdsToProjectElements(project, action.selectedElementIds).slice(0, 1),
  };
}

export function reduceRestoreSnapshot(
  state: EditorState,
  action: Extract<EditorAction, { type: "restoreSnapshot" }>,
): EditorState {
  const project = normalizeProjectForState(action.project);

  return {
    ...state,
    isDirty: true,
    project,
    selectedElementIds: filterSelectedIdsToProjectElements(project, action.selectedElementIds).slice(0, 1),
  };
}

export function reduceSetBackgroundField(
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

export function reduceSetCanvasSize(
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

const SERVER_ACK_META_KEYS = new Set(["createdAt", "updatedAt"]);

function isServerAckMetaPatch(patch: Record<string, unknown>): boolean {
  const keys = Object.keys(patch);

  return keys.length > 0 && keys.every((key) => SERVER_ACK_META_KEYS.has(key));
}

export function reducePatchProjectMeta(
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
    // Server revision ack during save-loop retry must not re-mark the document dirty.
    isDirty: isServerAckMetaPatch(action.patch) ? state.isDirty : true,
    project: {
      ...state.project,
      ...action.patch,
    },
  };
}
