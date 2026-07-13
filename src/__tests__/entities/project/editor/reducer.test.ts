import { describe, expect, it, vi } from "vitest";

import {
  createInitialEditorState,
  editorReducer,
  getSelectedElement,
  getSelectedElements,
} from "@/entities/project/editor/reducer";

import type { EditorProject, ProjectConfig, TextElement } from "@/entities/project/types";

vi.mock("@/shared/lib/poster-background", () => ({
  defaultPosterBackground: () => ({
    color: "#0f172a",
    imageId: null,
    objectFit: "cover",
    objectPosition: "center",
    imageVisible: true,
  }),
}));

const defaultConfig = (): ProjectConfig => ({
  version: 1,
  width: 2480,
  height: 3508,
  posterSizePresetId: "a4",
  background: {
    color: "#000000",
    imageId: null,
    objectFit: "cover",
    objectPosition: "center",
    imageVisible: true,
  },
  elements: [],
});

function mergeProjectConfig(overrides?: Partial<ProjectConfig>): ProjectConfig {
  const base = defaultConfig();

  return {
    version: base.version,
    width: overrides?.width ?? base.width,
    height: overrides?.height ?? base.height,
    posterSizePresetId: overrides?.posterSizePresetId ?? base.posterSizePresetId,
    background: {
      ...base.background,
      ...overrides?.background,
    },
    elements: overrides?.elements ?? base.elements,
  };
}

const mockElement = (overrides: Partial<TextElement> = {}): TextElement => ({
  id: "elem-1",
  type: "text",
  name: "Text Layer",
  layerOrder: 0,
  x: 100,
  y: 200,
  width: 300,
  height: 50,
  rotation: 0,
  locked: false,
  visible: true,
  config: {
    text: "Hello",
    color: "#ffffff",
    fontFamily: "Inter",
    fontSize: 24,
    align: "center",
  },
  ...overrides,
});

const mockProject = (overrides: Partial<EditorProject> = {}): EditorProject => {
  const { config: configOverrides, ...projectFields } = overrides;

  return {
    id: "project-1",
    name: "Test Project",
    ...projectFields,
    config: mergeProjectConfig(configOverrides),
  };
};

const withElements = (elements: TextElement[], overrides: Partial<EditorProject> = {}): EditorProject => {
  const { config: configOverrides, ...projectFields } = overrides;

  return mockProject({
    ...projectFields,
    config: mergeProjectConfig({ ...configOverrides, elements }),
  });
};

const MOCK_SERVER_REVISION = "2026-06-01T00:00:00.000Z";

describe("createInitialEditorState", () => {
  it("creates state with normalized project", () => {
    const project = withElements([mockElement()]);
    const state = createInitialEditorState(project);

    expect(state.project.id).toBe("project-1");
    expect(state.isDirty).toBe(false);
    expect(state.selectedElementIds).toEqual([]);
    expect(state.lastSavedAt).toBeNull();
  });
});

describe("editorReducer", () => {
  describe("load action", () => {
    it("loads a project and resets state", () => {
      const initial = createInitialEditorState(mockProject());
      const newProject = mockProject({ id: "project-2", name: "New Project" });
      const state = editorReducer(initial, { type: "load", project: newProject });

      expect(state.project.id).toBe("project-2");
      expect(state.isDirty).toBe(false);
      expect(state.selectedElementIds).toEqual([]);
    });
  });

  describe("setSelection action", () => {
    it("sets selected element IDs", () => {
      const state = createInitialEditorState(mockProject());
      const next = editorReducer(state, { type: "setSelection", elementIds: ["elem-1"] });

      expect(next.selectedElementIds).toEqual(["elem-1"]);
    });

    it("keeps every selected element when multiple IDs are provided", () => {
      const state = createInitialEditorState(mockProject());
      const next = editorReducer(state, { type: "setSelection", elementIds: ["elem-1", "elem-2"] });

      expect(next.selectedElementIds).toEqual(["elem-1", "elem-2"]);
    });

    it("restores multi-selection from an older snapshot", () => {
      const project = withElements([mockElement({ id: "elem-1" }), mockElement({ id: "elem-2" })]);
      const state = createInitialEditorState(project);

      const next = editorReducer(state, {
        type: "restoreSnapshot",
        project,
        selectedElementIds: ["elem-1", "elem-2"],
      });

      expect(next.selectedElementIds).toEqual(["elem-1", "elem-2"]);
    });
  });

  describe("setBackgroundField action", () => {
    it("updates a background field", () => {
      const state = createInitialEditorState(mockProject());

      const next = editorReducer(state, {
        type: "setBackgroundField",
        field: "color",
        value: "#ff0000",
      });

      expect(next.project.config.background.color).toBe("#ff0000");
      expect(next.isDirty).toBe(true);
    });

    it("is a no-op when the field value is unchanged", () => {
      const state = createInitialEditorState(
        mockProject({
          config: {
            ...defaultConfig(),
            background: { ...defaultConfig().background, color: "#0F172A" },
          },
        }),
      );

      const next = editorReducer(state, {
        type: "setBackgroundField",
        field: "color",
        value: "#0f172a",
      });

      expect(next).toBe(state);
      expect(next.isDirty).toBe(false);
    });
  });

  describe("setCanvasSize action", () => {
    it("validates positive dimensions", () => {
      const state = createInitialEditorState(mockProject());

      const next = editorReducer(state, {
        type: "setCanvasSize",
        height: 0,
        width: 0,
      });

      expect(next).toBe(state);
    });

    it("updates poster dimensions", () => {
      const state = createInitialEditorState(mockProject());

      const next = editorReducer(state, {
        type: "setCanvasSize",
        height: 4000,
        width: 3000,
        posterSizePresetId: "a3",
      });

      expect(next.project.config.width).toBe(3000);
      expect(next.project.config.height).toBe(4000);
      expect(next.project.config.posterSizePresetId).toBe("a3");
      expect(next.isDirty).toBe(true);
    });
  });

  describe("updateElement action", () => {
    it("updates an element by id", () => {
      const project = withElements([mockElement({ id: "e1" })]);
      const state = createInitialEditorState(project);

      const next = editorReducer(state, {
        type: "updateElement",
        elementId: "e1",
        patch: { name: "Updated Layer" },
      });

      const el = next.project.config.elements.find((e) => e.id === "e1");

      expect(el?.name).toBe("Updated Layer");
      expect(next.isDirty).toBe(true);
    });

    it("is a no-op when the patch does not change the element", () => {
      const project = withElements([mockElement({ id: "e1", name: "Same" })]);
      const state = createInitialEditorState(project);

      const next = editorReducer(state, {
        type: "updateElement",
        elementId: "e1",
        patch: { name: "Same" },
      });

      expect(next).toBe(state);
    });
  });

  describe("removeElement action", () => {
    it("removes element by id", () => {
      const project = withElements([mockElement({ id: "e1" }), mockElement({ id: "e2" })]);
      const state = createInitialEditorState(project);

      const next = editorReducer(state, {
        type: "removeElement",
        elementId: "e1",
      });

      expect(next.project.config.elements).toHaveLength(1);
      expect(next.project.config.elements[0]?.id).toBe("e2");
    });
  });

  describe("removeElements action", () => {
    it("removes multiple elements", () => {
      const project = withElements([mockElement({ id: "e1" }), mockElement({ id: "e2" }), mockElement({ id: "e3" })]);
      const state = createInitialEditorState(project);

      const next = editorReducer(state, {
        type: "removeElements",
        elementIds: ["e1", "e3"],
      });

      expect(next.project.config.elements).toHaveLength(1);
      expect(next.project.config.elements[0]?.id).toBe("e2");
    });

    it("clears selected IDs that belong to removed elements", () => {
      const project = withElements([mockElement({ id: "e1" }), mockElement({ id: "e2" })]);
      const state = { ...createInitialEditorState(project), selectedElementIds: ["e1", "e2"] };

      const next = editorReducer(state, {
        type: "removeElements",
        elementIds: ["e1"],
      });

      expect(next.selectedElementIds).toEqual(["e2"]);
    });
  });

  describe("markSaved action", () => {
    it("marks state as clean", () => {
      const state = { ...createInitialEditorState(mockProject()), isDirty: true };
      const next = editorReducer(state, { type: "markSaved" });

      expect(next.isDirty).toBe(false);
      expect(next.lastSavedAt).toBeTruthy();
    });
  });

  describe("patchProjectMeta action", () => {
    it("patches project metadata", () => {
      const state = createInitialEditorState(mockProject());

      const next = editorReducer(state, {
        type: "patchProjectMeta",
        patch: { name: "New Name", updatedAt: MOCK_SERVER_REVISION },
      });

      expect(next.project.name).toBe("New Name");
      expect(next.project.updatedAt).toBe(MOCK_SERVER_REVISION);
      expect(next.isDirty).toBe(true);
    });

    it("does not mark dirty when only the server revision is acked", () => {
      const state = createInitialEditorState(mockProject());

      const next = editorReducer(state, {
        type: "patchProjectMeta",
        patch: { updatedAt: MOCK_SERVER_REVISION },
      });

      expect(next.project.updatedAt).toBe(MOCK_SERVER_REVISION);
      expect(next.isDirty).toBe(false);
    });

    it("keeps dirty when acking the server revision during an in-flight save retry", () => {
      const state = { ...createInitialEditorState(mockProject()), isDirty: true };

      const next = editorReducer(state, {
        type: "patchProjectMeta",
        patch: { updatedAt: MOCK_SERVER_REVISION },
      });

      expect(next.project.updatedAt).toBe(MOCK_SERVER_REVISION);
      expect(next.isDirty).toBe(true);
    });
  });
});

describe("getSelectedElement", () => {
  it("returns the first selected element", () => {
    const state = {
      ...createInitialEditorState(withElements([mockElement({ id: "e1" }), mockElement({ id: "e2" })])),
      selectedElementIds: ["e2"],
    };

    expect(getSelectedElement(state)?.id).toBe("e2");
  });

  it("returns null when nothing is selected", () => {
    const state = createInitialEditorState(mockProject());

    expect(getSelectedElement(state)).toBeNull();
  });
});

describe("getSelectedElements", () => {
  it("returns all selected elements in order", () => {
    const elements = [mockElement({ id: "e1" }), mockElement({ id: "e2" })];

    const state = {
      ...createInitialEditorState(withElements(elements)),
      selectedElementIds: ["e1", "e2"],
    };

    const selected = getSelectedElements(state);

    expect(selected).toHaveLength(2);
    expect(selected[0]?.id).toBe("e1");
    expect(selected[1]?.id).toBe("e2");
  });

  it("filters out non-existent IDs", () => {
    const elements = [mockElement({ id: "e1" })];

    const state = {
      ...createInitialEditorState(withElements(elements)),
      selectedElementIds: ["e1", "nonexistent"],
    };

    expect(getSelectedElements(state)).toHaveLength(1);
  });
});
