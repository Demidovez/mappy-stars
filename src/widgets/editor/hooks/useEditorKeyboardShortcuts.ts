import { type RefObject, useEffect } from "react";

import { type EditorAction, type EditorState } from "@/entities/project";
import { trackUmamiEvent } from "@/shared/lib/umami";

type EditorKeyboardShortcutsParams = {
  stateRef: RefObject<EditorState>;
  dispatchWithHistory: (action: EditorAction) => void;
  hasFuture: () => boolean;
  hasPast: () => boolean;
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
 * Global editor keyboard shortcuts: undo/redo (⌘/Ctrl+Z, ⇧ or Ctrl+Y), Escape to clear
 * selection and Delete/Backspace to remove it — ignored while typing in fields or dialogs.
 */
export function useEditorKeyboardShortcuts({
  stateRef,
  dispatchWithHistory,
  undo,
  redo,
  hasPast,
  hasFuture,
}: EditorKeyboardShortcutsParams) {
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

      if (handleHistoryShortcut(event, { undo, redo, hasPast, hasFuture })) {
        return;
      }

      handleSelectionShortcut(event, stateRef.current.selectedElementIds, dispatchWithHistory);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stateRef, dispatchWithHistory, redo, undo, hasPast, hasFuture]);
}
