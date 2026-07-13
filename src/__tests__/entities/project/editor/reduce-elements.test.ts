import { describe, expect, it } from "vitest";

import { createElement, type EditorState } from "@/entities/project";
import { reduceAddElement } from "@/entities/project/editor/reduce-elements";

function makeState(): EditorState {
  return {
    isDirty: false,
    lastSavedAt: null,
    project: {
      id: "project-1",
      name: "Poster",
      config: {
        background: {
          color: "#ffffff",
          imageId: null,
          imageVisible: true,
          objectFit: "cover",
          objectPosition: "center",
        },
        elements: [createElement("text", 0)],
        height: 1200,
        posterSizePresetId: "a3",
        version: 1,
        width: 800,
      },
    },
    selectedElementIds: [],
  };
}

describe("reduceAddElement", () => {
  it("numbers additional elements of the same type", () => {
    const first = reduceAddElement(makeState(), { elementType: "text", type: "addElement" });
    const second = reduceAddElement(first, { elementType: "text", type: "addElement" });

    expect(first.project.config.elements.at(-1)?.name).toBe("Text (2)");
    expect(second.project.config.elements.at(-1)?.name).toBe("Text (3)");
  });
});
