import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type EditorProject, type EditorState } from "@/entities/project";
import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import { EDITOR_AUTOSAVE_QUIET_MS } from "@/shared/lib/editor-autosave";
import { useEditorAutosave } from "@/widgets/editor/hooks/useEditorAutosave";

function makeProject(overrides: Partial<EditorProject> = {}): EditorProject {
  return {
    id: "p1",
    name: "Poster",
    createdAt: "2026-07-04T10:00:00.000Z",
    updatedAt: "2026-07-04T10:00:00.000Z",
    config: createDefaultProjectConfig(),
    ...overrides,
  };
}

function makeDirtyState(project: EditorProject): EditorState {
  return {
    project,
    selectedElementIds: [],
    isDirty: true,
    lastSavedAt: null,
  };
}

describe("useEditorAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not schedule a PUT while flushSave is already in flight", async () => {
    const flushSave = vi.fn(() => new Promise<EditorProject>(() => {}));
    const flushSaveHolderRef = { current: { fn: flushSave } };
    const saveInFlightRef = { current: true };
    const project = makeProject({ name: "Draft" });
    const stateRef = { current: makeDirtyState(project) };

    const { rerender } = renderHook(
      ({ state }) => useEditorAutosave({ state, stateRef, flushSaveHolderRef, saveInFlightRef }),
      { initialProps: { state: stateRef.current } },
    );

    const edited = makeProject({ name: "Draft v2" });

    stateRef.current = makeDirtyState(edited);

    await act(async () => {
      rerender({ state: stateRef.current });
      await vi.advanceTimersByTimeAsync(EDITOR_AUTOSAVE_QUIET_MS + 5_000);
    });

    expect(flushSave).not.toHaveBeenCalled();
  });

  it("debounces a persist PUT after the quiet window when idle", async () => {
    const flushSave = vi.fn((project: EditorProject) => Promise.resolve(project));
    const flushSaveHolderRef = { current: { fn: flushSave } };
    const saveInFlightRef = { current: false };
    const project = makeProject({ name: "Draft" });
    const stateRef = { current: makeDirtyState(project) };

    renderHook(() => useEditorAutosave({ state: stateRef.current, stateRef, flushSaveHolderRef, saveInFlightRef }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(EDITOR_AUTOSAVE_QUIET_MS + 2_500);
    });

    expect(flushSave).toHaveBeenCalledTimes(1);
  });
});
