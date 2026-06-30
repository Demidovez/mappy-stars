import { type RefObject, useCallback, useRef, useState } from "react";

import { type EditorAction, type EditorProject, type EditorState } from "@/entities/project";
import { editorReducer } from "@/entities/project/editor/reducer";

const MERGE_HISTORY_MS = 450;

const HISTORY_RECORDING_ACTION_TYPES = new Set<EditorAction["type"]>([
  "setBackgroundField",
  "setCanvasSize",
  "addElement",
  "duplicateElement",
  "removeElement",
  "removeElements",
  "updateElement",
  "updateConfig",
  "moveElement",
  "moveElements",
  "moveElementLayerOrder",
  "patchProjectMeta",
]);

const MERGE_COALESCE_ACTION_TYPES = new Set<EditorAction["type"]>([
  "setBackgroundField",
  "updateConfig",
  "updateElement",
]);

function isReducerNoOp(state: EditorState, action: EditorAction): boolean {
  return editorReducer(state, action) === state;
}

function shouldPushHistorySnapshot(action: EditorAction, mergeCoalesceUntilRef: RefObject<number>): boolean {
  if (action.type === "moveElement" || action.type === "moveElements") {
    return false;
  }

  if (!MERGE_COALESCE_ACTION_TYPES.has(action.type)) {
    return true;
  }

  const now = Date.now();

  if (now < mergeCoalesceUntilRef.current) {
    return false;
  }

  mergeCoalesceUntilRef.current = now + MERGE_HISTORY_MS;

  return true;
}

function pushHistorySnapshot(
  state: EditorState,
  pastRef: RefObject<HistorySnapshot[]>,
  futureRef: RefObject<HistorySnapshot[]>,
  syncHistoryHud: () => void,
): void {
  pastRef.current.push({
    project: structuredClone(state.project),
    selectedElementIds: [...state.selectedElementIds],
  });
  futureRef.current = [];
  syncHistoryHud();
}

interface HistorySnapshot {
  project: EditorProject;
  selectedElementIds: string[];
}

type EditorHistoryParams = {
  stateRef: RefObject<EditorState>;
  dispatchRaw: (action: EditorAction) => void;
};

/**
 * Undo/redo history for the editor reducer: snapshots are pushed before recording actions
 * (with short-window coalescing for typed/dragged edits) and replayed via `restoreSnapshot`.
 */
export function useEditorHistory({ stateRef, dispatchRaw }: EditorHistoryParams) {
  const pastRef = useRef<HistorySnapshot[]>([]);
  const futureRef = useRef<HistorySnapshot[]>([]);
  const mergeCoalesceUntilRef = useRef(0);

  const [historyHud, setHistoryHud] = useState({
    canUndo: false,
    canRedo: false,
  });

  const syncHistoryHud = useCallback(() => {
    setHistoryHud({
      canUndo: pastRef.current.length > 0,
      canRedo: futureRef.current.length > 0,
    });
  }, []);

  const dispatchWithHistory = useCallback(
    (action: EditorAction) => {
      if (action.type === "restoreSnapshot" || action.type === "syncProjectFromServer") {
        dispatchRaw(action);

        return;
      }

      if (action.type === "load") {
        pastRef.current = [];
        futureRef.current = [];
        syncHistoryHud();
        dispatchRaw(action);

        return;
      }

      if (action.type === "setSelection" || action.type === "markSaved") {
        dispatchRaw(action);

        return;
      }

      const recordsHistory = HISTORY_RECORDING_ACTION_TYPES.has(action.type);

      if (recordsHistory && isReducerNoOp(stateRef.current, action)) {
        return;
      }

      if (recordsHistory && shouldPushHistorySnapshot(action, mergeCoalesceUntilRef)) {
        pushHistorySnapshot(stateRef.current, pastRef, futureRef, syncHistoryHud);
      }

      dispatchRaw(action);
    },
    [stateRef, dispatchRaw, syncHistoryHud],
  );

  const undo = useCallback(() => {
    if (pastRef.current.length === 0) {
      return;
    }

    const prev = pastRef.current.pop();

    if (prev === undefined) {
      return;
    }

    const s = stateRef.current;

    futureRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    dispatchRaw({
      type: "restoreSnapshot",
      project: prev.project,
      selectedElementIds: prev.selectedElementIds,
    });
    syncHistoryHud();
  }, [stateRef, dispatchRaw, syncHistoryHud]);

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) {
      return;
    }

    const next = futureRef.current.pop();

    if (next === undefined) {
      return;
    }

    const s = stateRef.current;

    pastRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    dispatchRaw({
      type: "restoreSnapshot",
      project: next.project,
      selectedElementIds: next.selectedElementIds,
    });
    syncHistoryHud();
  }, [stateRef, dispatchRaw, syncHistoryHud]);

  const onMoveGestureStart = useCallback(() => {
    const s = stateRef.current;

    pastRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    futureRef.current = [];
    mergeCoalesceUntilRef.current = 0;
    syncHistoryHud();
  }, [stateRef, syncHistoryHud]);

  const hasPast = useCallback(() => pastRef.current.length > 0, []);
  const hasFuture = useCallback(() => futureRef.current.length > 0, []);

  return {
    dispatchWithHistory,
    undo,
    redo,
    onMoveGestureStart,
    canUndo: historyHud.canUndo,
    canRedo: historyHud.canRedo,
    hasPast,
    hasFuture,
  };
}
