import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type EditorAction, type EditorProject, type EditorState } from "@/entities/project";
import { useProjectSave } from "@/widgets/editor/hooks/useProjectSave";

function makeProject(overrides: Partial<EditorProject> = {}): EditorProject {
  return {
    id: "p1",
    name: "Poster",
    updatedAt: "2026-07-04T10:00:00.000Z",
    config: { elements: [] } as unknown as EditorProject["config"],
    ...overrides,
  };
}

function makeState(project: EditorProject): EditorState {
  return {
    project,
    selectedElementIds: [],
    isDirty: true,
    lastSavedAt: null,
  };
}

describe("useProjectSave — optimistic-concurrency base across save-loop retries", () => {
  let stateRef: { current: EditorState };
  let dispatched: EditorAction[];

  /**
   * Records actions like the real reducer dispatch, but only applies
   * `syncProjectFromServer` (so the loop can terminate). `patchProjectMeta` is
   * deliberately NOT applied to `stateRef`, mimicking React's deferred state
   * flush: the loop's next iteration must not rely on it having landed.
   */
  const dispatchRaw = (action: EditorAction) => {
    dispatched.push(action);

    if (action.type === "syncProjectFromServer") {
      stateRef.current = { ...stateRef.current, project: action.project, isDirty: false };
    }
  };

  beforeEach(() => {
    dispatched = [];
    stateRef = { current: makeState(makeProject()) };
  });

  it("sends the server-acknowledged revision (not the stale one) on the edited-during-save retry", async () => {
    const sentRevisions: Array<string | undefined> = [];

    const save = vi.fn((project: EditorProject): Promise<EditorProject> => {
      sentRevisions.push(project.updatedAt);

      if (save.mock.calls.length === 1) {
        // The user keeps editing while the first PUT is in flight: new project
        // identity, still the old revision (the reducer never bumps updatedAt).
        stateRef.current = {
          ...stateRef.current,
          project: { ...stateRef.current.project, name: "Poster (edited)" },
          isDirty: true,
        };

        return Promise.resolve({ ...project, updatedAt: "2026-07-04T10:00:01.000Z" });
      }

      return Promise.resolve({ ...project, updatedAt: "2026-07-04T10:00:02.000Z" });
    });

    const { result } = renderHook(() => useProjectSave({ save, sessionRef: { current: {} }, stateRef, dispatchRaw }));

    await result.current.flushSaveHolderRef.current.fn(stateRef.current.project, true);

    // Without the revision carry-over the second PUT re-sends the stale base and
    // the server rejects it with 409 ("Project changed elsewhere" in one tab).
    expect(sentRevisions).toEqual(["2026-07-04T10:00:00.000Z", "2026-07-04T10:00:01.000Z"]);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("also advances the revision in the reducer on retry so later saves outside the loop stay fresh", async () => {
    const save = vi.fn((project: EditorProject): Promise<EditorProject> => {
      if (save.mock.calls.length === 1) {
        stateRef.current = {
          ...stateRef.current,
          project: { ...stateRef.current.project, name: "Poster (edited)" },
          isDirty: true,
        };
      }

      return Promise.resolve({ ...project, updatedAt: `rev-${save.mock.calls.length}` });
    });

    const { result } = renderHook(() => useProjectSave({ save, sessionRef: { current: {} }, stateRef, dispatchRaw }));

    await result.current.flushSaveHolderRef.current.fn(stateRef.current.project, true);

    expect(dispatched).toContainEqual({ type: "patchProjectMeta", patch: { updatedAt: "rev-1" } });
  });

  it("saves once with the current revision when nothing changes mid-flight", async () => {
    const save = vi.fn((project: EditorProject): Promise<EditorProject> => {
      return Promise.resolve({ ...project, updatedAt: "2026-07-04T11:00:00.000Z" });
    });

    const { result } = renderHook(() => useProjectSave({ save, sessionRef: { current: {} }, stateRef, dispatchRaw }));

    await result.current.flushSaveHolderRef.current.fn(stateRef.current.project, true);

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0]?.updatedAt).toBe("2026-07-04T10:00:00.000Z");
    expect(dispatched.some((action) => action.type === "patchProjectMeta")).toBe(false);
  });
});
