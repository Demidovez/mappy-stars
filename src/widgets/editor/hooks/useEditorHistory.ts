import { type RefObject, useCallback, useMemo, useRef, useState } from "react";

import { type EditorAction, type EditorState } from "@/entities/project";
import { applyProjectPatch, diffProjects, type ProjectPatch } from "@/entities/project/editor/history-patch";
import { editorReducer } from "@/entities/project/editor/reducer";

const MERGE_HISTORY_MS = 450;
/**
 * Caps the undo/redo stacks so a long session can't grow history without bound (H20).
 * Each entry is a compact bidirectional delta (changed elements/fields only), not a full
 * clone, so the ceiling is small in practice.
 */
const MAX_HISTORY_ENTRIES = 100;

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

/** Same-type rapid edits (typing a field, dragging a slider) collapse into one undo step. */
const MERGE_COALESCE_ACTION_TYPES = new Set<EditorAction["type"]>([
  "setBackgroundField",
  "updateConfig",
  "updateElement",
]);

const MOVE_ACTION_TYPES = new Set<EditorAction["type"]>(["moveElement", "moveElements"]);

interface HistoryEntry {
  nextSelectedElementIds: string[];
  patch: ProjectPatch;
  prevSelectedElementIds: string[];
}

/**
 * A run of edits that collapse into one undo step. `gesture` = a move/nudge (merges every
 * move until the gesture ends); `coalesce` = same-type rapid edits within a time window.
 */
type MergeMode = "coalesce" | "gesture" | null;

/** Mutable tracking for the current mergeable run (the top `past` entry, kept as baseline→latest). */
interface MergeState {
  baseline: EditorState | null;
  mode: MergeMode;
  started: boolean;
  until: number;
}

interface HistoryStacks {
  futureRef: RefObject<HistoryEntry[]>;
  mergeRef: RefObject<MergeState>;
  pastRef: RefObject<HistoryEntry[]>;
}

function buildEntry(before: EditorState, after: EditorState): HistoryEntry {
  return {
    patch: diffProjects(before.project, after.project),
    prevSelectedElementIds: [...before.selectedElementIds],
    nextSelectedElementIds: [...after.selectedElementIds],
  };
}

function pushEntry(pastRef: RefObject<HistoryEntry[]>, entry: HistoryEntry): void {
  pastRef.current.push(entry);

  if (pastRef.current.length > MAX_HISTORY_ENTRIES) {
    pastRef.current.splice(0, pastRef.current.length - MAX_HISTORY_ENTRIES);
  }
}

function resetMerge(merge: MergeState): void {
  merge.baseline = null;
  merge.mode = null;
  merge.until = 0;
  merge.started = false;
}

/**
 * Records one reducer edit: either merges it into the current run's single entry (move
 * gesture, or same-type edit within the coalesce window) or starts a fresh capped entry.
 */
function recordEdit(stacks: HistoryStacks, before: EditorState, after: EditorState, action: EditorAction): void {
  const merge = stacks.mergeRef.current;
  const isMove = MOVE_ACTION_TYPES.has(action.type);
  const isCoalesce = MERGE_COALESCE_ACTION_TYPES.has(action.type);
  const now = Date.now();
  const { baseline } = merge;
  const canMergeGesture = merge.started && merge.mode === "gesture" && isMove && baseline;
  const inCoalesceRun = merge.started && merge.mode === "coalesce";
  const canMergeCoalesce = inCoalesceRun && isCoalesce && now < merge.until && baseline;

  if (canMergeGesture || canMergeCoalesce) {
    // Keep the current run as a single entry of baseline → latest state.
    stacks.pastRef.current[stacks.pastRef.current.length - 1] = buildEntry(baseline, after);

    if (canMergeCoalesce) {
      merge.until = now + MERGE_HISTORY_MS;
    }

    return;
  }

  // A move gesture pre-arms its baseline via onMoveGestureStart; honor it for the first
  // move so the whole drag reverts in one step.
  const gestureArmed = merge.mode === "gesture" && isMove && !merge.started;
  const entryBaseline = gestureArmed && baseline ? baseline : before;

  stacks.futureRef.current = [];
  pushEntry(stacks.pastRef, buildEntry(entryBaseline, after));

  if (isMove) {
    merge.baseline = entryBaseline;
    merge.mode = "gesture";
    merge.until = 0;
    merge.started = true;
  } else if (isCoalesce) {
    merge.baseline = before;
    merge.mode = "coalesce";
    merge.until = now + MERGE_HISTORY_MS;
    merge.started = true;
  } else {
    resetMerge(merge);
  }
}

type EditorHistoryParams = {
  stateRef: RefObject<EditorState>;
  commitState: (next: EditorState) => void;
  dispatchRaw: (action: EditorAction) => void;
};

/**
 * Undo/redo history for the editor reducer. Each step is a bidirectional delta (only the
 * changed elements/fields), not a full deep clone, and the stacks are capped — so long
 * sessions stay memory-bounded (H20). Consecutive move/nudge and same-type rapid edits
 * merge into a single entry. History is in-memory only and is cleared when a project loads
 * (it does not persist across reloads).
 */
export function useEditorHistory({ stateRef, dispatchRaw, commitState }: EditorHistoryParams) {
  const pastRef = useRef<HistoryEntry[]>([]);
  const futureRef = useRef<HistoryEntry[]>([]);
  const mergeRef = useRef<MergeState>({ baseline: null, mode: null, until: 0, started: false });
  const stacks = useMemo<HistoryStacks>(() => ({ pastRef, futureRef, mergeRef }), []);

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
        resetMerge(mergeRef.current);
        syncHistoryHud();
        dispatchRaw(action);

        return;
      }

      if (!HISTORY_RECORDING_ACTION_TYPES.has(action.type)) {
        // setSelection, markSaved, and anything else non-recording: pass through.
        dispatchRaw(action);

        return;
      }

      const before = stateRef.current;
      const after = editorReducer(before, action);

      if (after === before) {
        // Reducer no-op — nothing to record or dispatch.
        return;
      }

      // Commit the SAME `after` we recorded — not dispatchRaw(action), which would
      // run the reducer a second time. For actions that mint ids/positions with
      // randomUUID()/Math.random() (addElement, duplicateElement, divider jitter)
      // the second roll diverges from the recorded snapshot, so undo/redo would
      // reference an element id/position that never got committed and could drop a
      // layer on redo.
      recordEdit(stacks, before, after, action);
      commitState(after);
      syncHistoryHud();
    },
    [stacks, stateRef, dispatchRaw, commitState, syncHistoryHud],
  );

  const undo = useCallback(() => {
    resetMerge(mergeRef.current);

    const entry = pastRef.current.pop();

    if (entry === undefined) {
      return;
    }

    const restored = applyProjectPatch(stateRef.current.project, entry.patch, "prev");

    futureRef.current.push(entry);
    dispatchRaw({
      type: "restoreSnapshot",
      project: restored,
      selectedElementIds: [...entry.prevSelectedElementIds],
    });
    syncHistoryHud();
  }, [stateRef, dispatchRaw, syncHistoryHud]);

  const redo = useCallback(() => {
    resetMerge(mergeRef.current);

    const entry = futureRef.current.pop();

    if (entry === undefined) {
      return;
    }

    const restored = applyProjectPatch(stateRef.current.project, entry.patch, "next");

    pushEntry(pastRef, entry);
    dispatchRaw({
      type: "restoreSnapshot",
      project: restored,
      selectedElementIds: [...entry.nextSelectedElementIds],
    });
    syncHistoryHud();
  }, [stateRef, dispatchRaw, syncHistoryHud]);

  const onMoveGestureStart = useCallback(() => {
    // Pre-arm a gesture baseline; the first move dispatch creates the entry.
    mergeRef.current = { baseline: stateRef.current, mode: "gesture", until: 0, started: false };
    futureRef.current = [];
    syncHistoryHud();
  }, [stateRef, syncHistoryHud]);

  const hasPast = useCallback(() => pastRef.current.length > 0, []);
  const hasFuture = useCallback(() => futureRef.current.length > 0, []);

  return useMemo(
    () => ({
      dispatchWithHistory,
      undo,
      redo,
      onMoveGestureStart,
      canUndo: historyHud.canUndo,
      canRedo: historyHud.canRedo,
      hasPast,
      hasFuture,
    }),
    [dispatchWithHistory, undo, redo, onMoveGestureStart, historyHud.canUndo, historyHud.canRedo, hasPast, hasFuture],
  );
}
