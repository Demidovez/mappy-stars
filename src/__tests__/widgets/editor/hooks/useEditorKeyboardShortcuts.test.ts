import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type EditorAction, type EditorElement, type EditorState } from "@/entities/project";
import { useEditorKeyboardShortcuts } from "@/widgets/editor/hooks/useEditorKeyboardShortcuts";

function element(overrides: Partial<EditorElement> & { id: string }): EditorElement {
  return { type: "text", x: 100, y: 100, locked: false, ...overrides } as unknown as EditorElement;
}

function makeStateRef(elements: EditorElement[], selectedElementIds: string[]) {
  const state = {
    isDirty: false,
    lastSavedAt: null,
    project: { config: { elements } },
    selectedElementIds,
  } as unknown as EditorState;

  return { current: state };
}

function renderShortcuts(elements: EditorElement[], selectedElementIds: string[]) {
  const dispatchWithHistory = vi.fn<(action: EditorAction) => void>();
  const onMoveGestureStart = vi.fn();
  const noop = () => false;

  renderHook(() =>
    useEditorKeyboardShortcuts({
      stateRef: makeStateRef(elements, selectedElementIds),
      dispatchWithHistory,
      onMoveGestureStart,
      undo: () => {},
      redo: () => {},
      hasPast: noop,
      hasFuture: noop,
    }),
  );

  return { dispatchWithHistory, onMoveGestureStart };
}

function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });

  // Dispatch from an element (not window) so the handler's HTMLElement target guard passes.
  document.body.dispatchEvent(event);

  return event;
}

describe("useEditorKeyboardShortcuts — arrow nudge", () => {
  it("nudges the selected layer by 1px", () => {
    const { dispatchWithHistory, onMoveGestureStart } = renderShortcuts([element({ id: "a" })], ["a"]);
    const event = press("ArrowRight");

    expect(event.defaultPrevented).toBe(true);
    expect(onMoveGestureStart).toHaveBeenCalledTimes(1);
    expect(dispatchWithHistory).toHaveBeenCalledWith({
      type: "moveElements",
      moves: [{ elementId: "a", x: 101, y: 100 }],
    });
  });

  it("nudges by 10px with Shift", () => {
    const { dispatchWithHistory } = renderShortcuts([element({ id: "a" })], ["a"]);

    press("ArrowUp", { shiftKey: true });

    expect(dispatchWithHistory).toHaveBeenCalledWith({
      type: "moveElements",
      moves: [{ elementId: "a", x: 100, y: 90 }],
    });
  });

  it("skips locked and canvas-frame layers", () => {
    const { dispatchWithHistory } = renderShortcuts(
      [
        element({ id: "movable" }),
        element({ id: "locked", locked: true }),
        element({ id: "frame", type: "canvas-frame" as EditorElement["type"] }),
      ],
      ["movable", "locked", "frame"],
    );

    press("ArrowLeft");

    expect(dispatchWithHistory).toHaveBeenCalledWith({
      type: "moveElements",
      moves: [{ elementId: "movable", x: 99, y: 100 }],
    });
  });

  it("ignores modified arrow keys (leaves them to the browser)", () => {
    const { dispatchWithHistory } = renderShortcuts([element({ id: "a" })], ["a"]);
    const event = press("ArrowRight", { metaKey: true });

    expect(event.defaultPrevented).toBe(false);
    expect(dispatchWithHistory).not.toHaveBeenCalled();
  });

  it("does nothing (and does not preventDefault) when nothing movable is selected", () => {
    const { dispatchWithHistory, onMoveGestureStart } = renderShortcuts([element({ id: "a" })], []);
    const event = press("ArrowRight");

    expect(event.defaultPrevented).toBe(false);
    expect(dispatchWithHistory).not.toHaveBeenCalled();
    expect(onMoveGestureStart).not.toHaveBeenCalled();
  });

  it("coalesces consecutive nudges into a single history entry", () => {
    const { dispatchWithHistory, onMoveGestureStart } = renderShortcuts([element({ id: "a" })], ["a"]);

    press("ArrowRight");
    press("ArrowRight");
    press("ArrowRight");

    expect(dispatchWithHistory).toHaveBeenCalledTimes(3);
    expect(onMoveGestureStart).toHaveBeenCalledTimes(1);
  });

  it("does not intercept arrows while typing in a field", () => {
    const input = document.createElement("input");

    document.body.appendChild(input);

    const { dispatchWithHistory } = renderShortcuts([element({ id: "a" })], ["a"]);
    const event = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });

    input.dispatchEvent(event);

    expect(dispatchWithHistory).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);

    input.remove();
  });
});
