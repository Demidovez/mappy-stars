import { type RefObject, useEffect, useRef } from "react";

import { type EditorAction, type EditorState } from "@/entities/project";
import { trackUmamiEvent } from "@/shared/lib/umami";

/** Element type that fills the poster and is never repositioned. Must match the reducer. */
const CANVAS_FRAME_TYPE = "canvas-frame";
/** Keyboard nudge step for the selected layer(s): 1px, or 10px with Shift. */
const NUDGE_STEP_PX = 1;
const NUDGE_STEP_SHIFT_PX = 10;
/**
 * Consecutive nudges within this window collapse into one undo entry (mirrors the
 * drag gesture, which snapshots once at the start). Also caps histm
 * hfroory growth eld-down arrow-key auto-repeat.
 */
const NUDGE_HISTORY_COALESCE_MS = 600;

const ARROW_KEY_DELTAS: Record<string, { dx: number; dy: number }> = {
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  ArrowUp: { dx: 0, dy: -1 },
};

type EditorKeyboardShortcutsParams = {
  stateRef: RefObject<EditorState>;
  dispatchWithHistory: (action: EditorAction) => void;
  hasFuture: () => boolean;
  hasPast: () => boolean;
  onMoveGestureStart: () => void;
  redo: () => void;
  undo: () => void;
};

type HistoryShortcutContext = {
  hasFuture: () => boolean;
  hasPast: () => boolean;
  redo: () => void;
  undo: () => void;
};

function applyRedo(event: KeyboardEvent, ctx: Pick<HistoryShortcutContext, "hasFuture" | "redo">): void {
  if (ctx.hasFuture()) {
    event.preventDefault();
    ctx.redo();
  }
}

function applyUndoOrRedo(event: KeyboardEvent, wantRedo: boolean, ctx: HistoryShortcutContext): void {
  if (wantRedo) {
    if (ctx.hasFuture()) {
      applyRedo(event, ctx);
      trackUmamiEvent("editor_redo");
      trackUmamiEvent("editor_keyboard_shortcut", { key: "mod+shift+z" });
    }

    return;
  }

  if (ctx.hasPast()) {
    event.preventDefault();
    ctx.undo();
    trackUmamiEvent("editor_undo");
    trackUmamiEvent("editor_keyboard_shortcut", { key: "mod+z" });
  }
}

/** Handles ⌘/Ctrl+Z (+⇧ for redo) and Ctrl+Y. Returns true when the event was a history shortcut. */
function handleHistoryShortcut(event: KeyboardEvent, ctx: HistoryShortcutContext): boolean {
  const mod = event.metaKey || event.ctrlKey;
  const isZ = event.key === "z" || event.key === "Z";

  if (mod && isZ) {
    applyUndoOrRedo(event, event.shiftKey, ctx);

    return true;
  }

  if (event.key === "y" && event.ctrlKey && !event.metaKey) {
    if (ctx.hasFuture()) {
      applyRedo(event, ctx);
      trackUmamiEvent("editor_redo");
      trackUmamiEvent("editor_keyboard_shortcut", { key: "ctrl+y" });
    }

    return true;
  }

  return false;
}

type NudgeShortcutContext = {
  /** Timestamp of the previous nudge, for coalescing history entries. */
  lastNudgeAtRef: RefObject<number>;
  dispatchWithHistory: (action: EditorAction) => void;
  onMoveGestureStart: () => void;
};

/**
 * Arrow-key nudge for the selected layer(s): 1px, or 10px with Shift (WCAG 2.1.1 —
 * layout must be operable without a pointer). Locked and canvas-frame layers are
 * skipped. Returns true when the event moved something.
 */
function handleNudgeShortcut(event: KeyboardEvent, state: EditorState, ctx: NudgeShortcutContext): boolean {
  const delta = ARROW_KEY_DELTAS[event.key];

  // Leave modified arrows to the browser/OS (word-jump, history nav, etc.).
  if (!delta || event.metaKey || event.ctrlKey || event.altKey) {
    return false;
  }

  const step = event.shiftKey ? NUDGE_STEP_SHIFT_PX : NUDGE_STEP_PX;
  const selectedIds = new Set(state.selectedElementIds);

  const moves = state.project.config.elements
    .filter((el) => selectedIds.has(el.id) && !el.locked && el.type !== CANVAS_FRAME_TYPE)
    .map((el) => ({ elementId: el.id, x: el.x + delta.dx * step, y: el.y + delta.dy * step }));

  // Nothing movable is selected — let the arrow key scroll the page as usual.
  if (moves.length === 0) {
    return false;
  }

  event.preventDefault();

  const now = Date.now();

  if (now - ctx.lastNudgeAtRef.current > NUDGE_HISTORY_COALESCE_MS) {
    ctx.onMoveGestureStart();
  }

  ctx.lastNudgeAtRef.current = now;
  ctx.dispatchWithHistory({ type: "moveElements", moves });
  trackUmamiEvent("canvas_element_move");
  trackUmamiEvent("editor_keyboard_shortcut", { key: event.shiftKey ? `Shift+${event.key}` : event.key });

  return true;
}

/** Handles Escape (clear selection) and Delete/Backspace (remove selection). */
function handleSelectionShortcut(
  event: KeyboardEvent,
  selectedIds: readonly string[],
  dispatchWithHistory: (action: EditorAction) => void,
): void {
  if (event.key === "Escape") {
    if (selectedIds.length === 0) {
      return;
    }

    event.preventDefault();
    dispatchWithHistory({ type: "setSelection", elementIds: [] });
    trackUmamiEvent("editor_keyboard_shortcut", { key: "Escape" });

    return;
  }

  if (event.key === "Delete" || event.key === "Backspace") {
    if (selectedIds.length === 0) {
      return;
    }

    event.preventDefault();
    dispatchWithHistory({ type: "removeElements", elementIds: selectedIds });
    trackUmamiEvent("canvas_delete_selected");
    trackUmamiEvent("editor_keyboard_shortcut", { key: event.key });
  }
}

/**
 * Global editor keyboard shortcuts: arrow keys nudge the selected layer(s) (1px, 10px with
 * Shift), undo/redo (⌘/Ctrl+Z, ⇧ or Ctrl+Y), Escape to clear selection and Delete/Backspace
 * to remove it — ignored while typing in fields or dialogs.
 */
export function useEditorKeyboardShortcuts({
  stateRef,
  dispatchWithHistory,
  onMoveGestureStart,
  undo,
  redo,
  hasPast,
  hasFuture,
}: EditorKeyboardShortcutsParams) {
  const lastNudgeAtRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        return;
      }

      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      if (target.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) {
        return;
      }

      if (handleNudgeShortcut(event, stateRef.current, { dispatchWithHistory, onMoveGestureStart, lastNudgeAtRef })) {
        return;
      }

      // A non-nudge action ends the current nudge burst, so the next nudge starts a fresh undo entry.
      lastNudgeAtRef.current = 0;

      if (handleHistoryShortcut(event, { undo, redo, hasPast, hasFuture })) {
        return;
      }

      handleSelectionShortcut(event, stateRef.current.selectedElementIds, dispatchWithHistory);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stateRef, dispatchWithHistory, onMoveGestureStart, redo, undo, hasPast, hasFuture]);
}
