import { describe, expect, it } from "vitest";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { applyProjectPatch, diffProjects } from "@/entities/project/editor/history-patch";

function el(id: string, over: Record<string, unknown> = {}): EditorElement {
  return { id, type: "text", x: 0, y: 0, width: 10, height: 10, config: {}, ...over } as unknown as EditorElement;
}

function project(elements: EditorElement[], over: Partial<EditorProject> = {}): EditorProject {
  return {
    id: "p1",
    name: "Project",
    config: {
      background: { color: "#fff" },
      elements,
      height: 400,
      posterSizePresetId: "a4-portrait",
      version: 1,
      width: 300,
    },
    ...over,
  } as unknown as EditorProject;
}

describe("diffProjects / applyProjectPatch — round trips", () => {
  it("restores the before state from the after state (prev direction) and vice versa", () => {
    const a = el("a");
    const before = project([a, el("b")]);
    const after = project([a, el("b", { x: 99 })]); // b moved
    const patch = diffProjects(before, after);

    expect(applyProjectPatch(after, patch, "prev")).toEqual(before);
    expect(applyProjectPatch(before, patch, "next")).toEqual(after);
  });

  it("only stores the elements that actually changed (structural sharing of the rest)", () => {
    const shared = el("a");
    const before = project([shared, el("b")]);
    const after = project([shared, el("b", { x: 5 })]);
    const patch = diffProjects(before, after);

    expect(Object.keys(patch.prevElements)).toEqual(["b"]);
    expect(Object.keys(patch.nextElements)).toEqual(["b"]);
    // Unchanged element "a" is reconstructed from the live state, not stored.
    expect(patch.prevElements.a).toBeUndefined();
  });

  it("handles added elements (undo removes them, redo re-adds)", () => {
    const before = project([el("a")]);
    const after = project([el("a"), el("b")]);
    const patch = diffProjects(before, after);

    expect(applyProjectPatch(after, patch, "prev").config.elements.map((e) => e.id)).toEqual(["a"]);
    expect(applyProjectPatch(before, patch, "next").config.elements.map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("handles removed elements (undo restores them, redo removes)", () => {
    const before = project([el("a"), el("b")]);
    const after = project([el("a")]);
    const patch = diffProjects(before, after);

    expect(applyProjectPatch(after, patch, "prev")).toEqual(before);
    expect(applyProjectPatch(before, patch, "next")).toEqual(after);
  });

  it("handles reordering", () => {
    const a = el("a");
    const b = el("b");
    const before = project([a, b]);
    const after = project([b, a]);
    const patch = diffProjects(before, after);

    expect(applyProjectPatch(after, patch, "prev").config.elements.map((e) => e.id)).toEqual(["a", "b"]);
    expect(applyProjectPatch(before, patch, "next").config.elements.map((e) => e.id)).toEqual(["b", "a"]);
  });

  it("captures changed config scalars, background, and project meta", () => {
    const before = project([], { name: "Old" });
    const after = project([], { name: "New" });

    after.config.width = 500;
    after.config.background = { color: "#000" } as EditorProject["config"]["background"];

    const patch = diffProjects(before, after);
    const undone = applyProjectPatch(after, patch, "prev");

    expect(undone.name).toBe("Old");
    expect(undone.config.width).toBe(300);
    expect(undone.config.background).toEqual({ color: "#fff" });

    const redone = applyProjectPatch(before, patch, "next");

    expect(redone.name).toBe("New");
    expect(redone.config.width).toBe(500);
    expect(redone.config.background).toEqual({ color: "#000" });
  });

  it("deep-clones stored elements so later mutation cannot corrupt history", () => {
    const before = project([el("a", { config: { size: 1 } })]);
    const after = project([el("a", { config: { size: 2 } })]);
    const patch = diffProjects(before, after);

    // Mutating the source after diffing must not affect the stored patch.
    (before.config.elements[0] as unknown as { config: { size: number } }).config.size = 999;

    const undone = applyProjectPatch(after, patch, "prev");

    expect((undone.config.elements[0] as unknown as { config: { size: number } }).config.size).toBe(1);
  });
});
