import { describe, expect, it } from "vitest";

import { createInitialEditorState, editorReducer } from "@/entities/project/editor/reducer";
import {
  createDefaultProjectConfig,
  mergeProjectConfig,
  parseProjectConfig,
  serializeProjectConfig,
} from "@/server/modules/editor/project-config";
import { toEditorState } from "@/server/modules/projects/project-serializers";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";
import { resolveSyncedProjectAfterSave } from "@/shared/lib/editor-save-sync";

import type { DividerElement, EditorProject, ProjectConfig } from "@/entities/project/types";
import type { ProjectRow } from "@/server/db/types";

const CUSTOM_SHAPE_DIVIDER_TYPE = "custom-shape";
const TEST_BUILTIN_SHAPE_ID = "floral-scroll-g";
const SECOND_BUILTIN_SHAPE_ID = "floral-scroll-h";
const TEST_BUILTIN_CUSTOM_SHAPE = { kind: "builtin" as const, builtinId: TEST_BUILTIN_SHAPE_ID };

function projectRowFromConfig(config: ProjectConfig): ProjectRow {
  const now = new Date("2026-07-02T12:00:00.000Z");

  return {
    id: "project-1",
    name: "Project",
    ownerId: "owner-1",
    guestTokenHash: null,
    guestTokenExpiresAt: null,
    config,
    thumbStorageFileId: null,
    thumbContentSignature: null,
    lastSavedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

function dividerElement(overrides: Partial<DividerElement> = {}): DividerElement {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    type: "divider",
    name: "Divider",
    layerOrder: 0,
    x: 0,
    y: 0,
    width: 800,
    height: 40,
    rotation: 0,
    locked: false,
    visible: true,
    config: {
      type: "solid",
      color: "#000000",
      opacity: 100,
      pattern: DEFAULT_DIVIDER_PATTERN,
    },
    ...overrides,
  };
}

describe("divider custom shape persistence", () => {
  it("round-trips builtin shape through merge and parse", () => {
    const existing = createDefaultProjectConfig();

    const merged = mergeProjectConfig(existing, {
      elements: [
        {
          type: "divider",
          name: "Divider",
          x: 0,
          y: 0,
          width: 800,
          height: 40,
          config: {
            type: CUSTOM_SHAPE_DIVIDER_TYPE,
            color: "#ff0000",
            opacity: 100,
            pattern: DEFAULT_DIVIDER_PATTERN,
            customShape: TEST_BUILTIN_CUSTOM_SHAPE,
          },
        },
      ],
    });

    const reparsed = parseProjectConfig(serializeProjectConfig(merged));
    const savedDivider = reparsed.elements.find((element) => element.type === "divider") as DividerElement;

    expect(savedDivider.config.type).toBe(CUSTOM_SHAPE_DIVIDER_TYPE);
    expect(savedDivider.config.customShape).toEqual(TEST_BUILTIN_CUSTOM_SHAPE);
  });

  it("syncProjectFromServer keeps selected builtin divider shape", () => {
    const project: EditorProject = {
      id: "project-1",
      name: "Project",
      createdAt: "",
      updatedAt: "",
      config: {
        ...createDefaultProjectConfig(),
        elements: [dividerElement()],
      },
    };

    let state = createInitialEditorState(project);

    state = editorReducer(state, {
      type: "updateConfig",
      elementId: dividerElement().id,
      patch: {
        type: CUSTOM_SHAPE_DIVIDER_TYPE,
        customShape: TEST_BUILTIN_CUSTOM_SHAPE,
      },
    });

    const saved: EditorProject = structuredClone(state.project);

    state = editorReducer(state, {
      type: "syncProjectFromServer",
      project: saved,
      selectedElementIds: [dividerElement().id],
    });

    const synced = state.project.config.elements[0] as DividerElement;

    expect(synced.config.type).toBe(CUSTOM_SHAPE_DIVIDER_TYPE);
    expect(synced.config.customShape).toEqual(TEST_BUILTIN_CUSTOM_SHAPE);
  });

  it("second shape change survives stale save response via resolveSyncedProjectAfterSave", () => {
    const existing = createDefaultProjectConfig();

    const firstMerged = mergeProjectConfig(existing, {
      elements: [
        {
          type: "divider",
          name: "Divider",
          x: 0,
          y: 0,
          width: 800,
          height: 40,
          config: {
            type: CUSTOM_SHAPE_DIVIDER_TYPE,
            color: "#ff0000",
            opacity: 100,
            pattern: DEFAULT_DIVIDER_PATTERN,
            customShape: TEST_BUILTIN_CUSTOM_SHAPE,
          },
        },
      ],
    });

    const firstSaved = toEditorState(projectRowFromConfig(parseProjectConfig(serializeProjectConfig(firstMerged))));
    const savedDivider = firstSaved.config.elements.find((element) => element.type === "divider");

    if (!savedDivider) {
      throw new Error("expected divider element after save round-trip");
    }

    const dividerId = savedDivider.id;

    const project: EditorProject = {
      id: firstSaved.id,
      name: firstSaved.name,
      createdAt: firstSaved.createdAt,
      updatedAt: firstSaved.updatedAt,
      config: firstSaved.config,
    };

    let state = createInitialEditorState(project);

    state = editorReducer(state, {
      type: "updateConfig",
      elementId: dividerId,
      patch: {
        type: CUSTOM_SHAPE_DIVIDER_TYPE,
        customShape: { kind: "builtin", builtinId: SECOND_BUILTIN_SHAPE_ID },
      },
    });

    const persisted = structuredClone(state.project);
    const staleResponse = structuredClone(firstSaved);
    const syncedProject = resolveSyncedProjectAfterSave(persisted, staleResponse);

    state = editorReducer(state, {
      type: "syncProjectFromServer",
      project: syncedProject,
      selectedElementIds: [dividerId],
    });

    const divider = state.project.config.elements.find((element) => element.id === dividerId) as DividerElement;

    expect(divider.config.customShape).toEqual({ kind: "builtin", builtinId: SECOND_BUILTIN_SHAPE_ID });
  });

  it("re-selecting the same builtin shape is a no-op", () => {
    const project: EditorProject = {
      id: "project-1",
      name: "Project",
      createdAt: "",
      updatedAt: "",
      config: {
        ...createDefaultProjectConfig(),
        elements: [
          dividerElement({
            config: {
              type: CUSTOM_SHAPE_DIVIDER_TYPE,
              color: "#000000",
              opacity: 100,
              pattern: DEFAULT_DIVIDER_PATTERN,
              customShape: TEST_BUILTIN_CUSTOM_SHAPE,
            },
          }),
        ],
      },
    };

    const state = createInitialEditorState(project);

    const next = editorReducer(state, {
      type: "updateConfig",
      elementId: dividerElement().id,
      patch: {
        type: CUSTOM_SHAPE_DIVIDER_TYPE,
        customShape: { kind: "builtin", builtinId: TEST_BUILTIN_SHAPE_ID },
      },
    });

    expect(next).toBe(state);
  });

  it("load action overwrites synced divider shape when initial project is stale", () => {
    const project: EditorProject = {
      id: "project-1",
      name: "Project",
      createdAt: "",
      updatedAt: "",
      config: {
        ...createDefaultProjectConfig(),
        elements: [dividerElement()],
      },
    };

    let state = createInitialEditorState(project);

    state = editorReducer(state, {
      type: "updateConfig",
      elementId: dividerElement().id,
      patch: {
        type: CUSTOM_SHAPE_DIVIDER_TYPE,
        customShape: TEST_BUILTIN_CUSTOM_SHAPE,
      },
    });

    const saved: EditorProject = structuredClone(state.project);

    state = editorReducer(state, {
      type: "syncProjectFromServer",
      project: saved,
      selectedElementIds: [dividerElement().id],
    });

    const staleInitial: EditorProject = structuredClone(project);

    state = editorReducer(state, {
      type: "load",
      project: staleInitial,
    });

    const loaded = state.project.config.elements[0] as DividerElement;

    expect(loaded.config.type).toBe("solid");
    expect(loaded.config.customShape).toBeUndefined();
  });
});
