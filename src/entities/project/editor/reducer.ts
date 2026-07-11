import { type EditorProject } from "../types";

import { normalizeProjectForState } from "./normalize-project";
import {
  reduceAddElement,
  reduceDuplicateElement,
  reduceMoveElement,
  reduceMoveElementLayerOrder,
  reduceMoveElements,
  reducePatchElement,
  reduceRemoveElement,
  reduceRemoveElements,
  reduceUpdateConfig,
} from "./reduce-elements";
import {
  reducePatchProjectMeta,
  reduceRestoreSnapshot,
  reduceSetBackgroundField,
  reduceSetCanvasSize,
  reduceSyncProjectFromServer,
} from "./reduce-project";

import type { EditorAction, EditorState } from "./types";

export type { EditorAction, EditorState } from "./types";
export { getSelectedElement, getSelectedElements } from "./selectors";

export function createInitialEditorState(project: EditorProject): EditorState {
  return {
    project: normalizeProjectForState(project),
    selectedElementIds: [],
    isDirty: false,
    lastSavedAt: null,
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
        selectedElementIds: action.elementIds.slice(0, 1),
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
