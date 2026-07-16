import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type EditorAction, type EditorElement, type EditorProject, type EditorState } from "@/entities/project";
import { createInitialEditorState, editorReducer } from "@/entities/project/editor/reducer";
import { useEditorHistory } from "@/widgets/editor/hooks/useEditorHistory";

function textEl(id: string, x: number, y: number): EditorElement {
  return {
    id,
    type: "text",
    x,
    y,
    width: 100,
    height: 40,
    rotation: 0,
    config: { text: id },
  } as unknown as EditorElement;
}

function initialProject(): EditorProject {
  return {
    id: "p1",
    name: "Project",
    config: {
      background: { color: "#ffffff" },
      elements: [textEl("a", 10, 10), textEl("b", 20, 20)],
      height: 400,
      posterSizePresetId: "a4-portrait",
      version: 1,
      width: 300,
    },
  } as unknown as EditorProject;
}

function harness() {
  const ref: { current: EditorState } = { current: createInitialEditorState(initialProject()) };

  // Mirrors EditorShell: commitState stores a precomputed snapshot; dispatchRaw
  // re-reduces (used only for load/restoreSnapshot inside the hook).
  const commitState = (next: EditorState) => {
    ref.current = next;
  };

  const dispatchRaw = (action: EditorAction) => {
    ref.current = editorReducer(ref.current, action);
  };

  const view = renderHook(() => useEditorHistory({ stateRef: ref, dispatchRaw, commitState }));

  return { ref, view };
}

function elementById(state: EditorState, id: string): EditorElement | undefined {
  return state.project.config.elements.find((e) => e.id === id);
}

beforeEach(() => {
  vi.useRealTimers();
});

describe("useEditorHistory", () => {
  it("redo restores the exact element that was committed for a nondeterministic add", () => {
    const { ref, view } = harness();
    const idsBefore = new Set(ref.current.project.config.elements.map((e) => e.id));

    act(() => {
      view.result.current.dispatchWithHistory({ type: "addElement", elementType: "text" });
    });

    const added = ref.current.project.config.elements.find((e) => !idsBefore.has(e.id));
    const committedId = added?.id ?? "";

    expect(committedId).not.toBe("");

    act(() => view.result.current.undo());
    expect(elementById(ref.current, committedId)).toBeUndefined();

    act(() => view.result.current.redo());
    // The redo must bring back the SAME id that was committed — not a second,
    // divergent randomUUID() roll (the pre-fix bug that could drop the layer).
    expect(elementById(ref.current, committedId)).toBeDefined();
    expect(ref.current.project.config.elements.filter((e) => e.id === committedId)).toHaveLength(1);
  });

  it("undoes and redoes a single edit", () => {
    const { ref, view } = harness();

    act(() => {
      view.result.current.dispatchWithHistory({ type: "updateElement", elementId: "a", patch: { x: 50 } });
    });

    expect(elementById(ref.current, "a")?.x).toBe(50);
    expect(view.result.current.canUndo).toBe(true);

    act(() => view.result.current.undo());
    expect(elementById(ref.current, "a")?.x).toBe(10);
    expect(view.result.current.canRedo).toBe(true);

    act(() => view.result.current.redo());
    expect(elementById(ref.current, "a")?.x).toBe(50);
  });

  it("coalesces rapid same-type edits into one undo step — even across different elements", () => {
    const { ref, view } = harness();

    act(() => {
      view.result.current.dispatchWithHistory({ type: "updateElement", elementId: "a", patch: { x: 55 } });
      view.result.current.dispatchWithHistory({ type: "updateElement", elementId: "b", patch: { x: 66 } });
    });

    expect(elementById(ref.current, "a")?.x).toBe(55);
    expect(elementById(ref.current, "b")?.x).toBe(66);

    // A single undo reverts BOTH coalesced edits back to their originals.
    act(() => view.result.current.undo());

    expect(elementById(ref.current, "a")?.x).toBe(10);
    expect(elementById(ref.current, "b")?.x).toBe(20);
    expect(view.result.current.canUndo).toBe(false);
  });

  it("collapses a move gesture (start + several moves) into a single undo step", () => {
    const { ref, view } = harness();

    act(() => {
      view.result.current.onMoveGestureStart();
      view.result.current.dispatchWithHistory({ type: "moveElements", moves: [{ elementId: "a", x: 30, y: 30 }] });
      view.result.current.dispatchWithHistory({ type: "moveElements", moves: [{ elementId: "a", x: 40, y: 40 }] });
      view.result.current.dispatchWithHistory({ type: "moveElements", moves: [{ elementId: "a", x: 90, y: 90 }] });
    });

    expect(elementById(ref.current, "a")).toMatchObject({ x: 90, y: 90 });

    act(() => view.result.current.undo());

    // One undo reverts the whole drag back to the pre-gesture position.
    expect(elementById(ref.current, "a")).toMatchObject({ x: 10, y: 10 });
    expect(view.result.current.canUndo).toBe(false);
  });

  it("clears the redo stack when a new edit happens after an undo", () => {
    const { view } = harness();

    act(() => view.result.current.dispatchWithHistory({ type: "updateElement", elementId: "a", patch: { x: 50 } }));
    act(() => view.result.current.undo());
    expect(view.result.current.canRedo).toBe(true);

    act(() => view.result.current.dispatchWithHistory({ type: "updateElement", elementId: "b", patch: { x: 77 } }));

    expect(view.result.current.canRedo).toBe(false);
  });

  it("caps the undo stack so long sessions stay bounded", () => {
    const { view } = harness();

    // 130 distinct, non-coalescing edits (each adds a new element).
    act(() => {
      for (let i = 0; i < 130; i++) {
        view.result.current.dispatchWithHistory({ type: "addElement", elementType: "text" });
      }
    });

    // Undo as far as possible; the stack is capped at 100 entries.
    let undos = 0;

    act(() => {
      while (view.result.current.hasPast()) {
        view.result.current.undo();
        undos += 1;

        if (undos > 200) {
          throw new Error("undo did not terminate");
        }
      }
    });

    expect(undos).toBe(100);
  });

  it("clears history when a project loads", () => {
    const { view } = harness();

    act(() => view.result.current.dispatchWithHistory({ type: "updateElement", elementId: "a", patch: { x: 50 } }));
    expect(view.result.current.canUndo).toBe(true);

    act(() => view.result.current.dispatchWithHistory({ type: "load", project: initialProject() }));

    expect(view.result.current.canUndo).toBe(false);
    expect(view.result.current.canRedo).toBe(false);
  });
});
