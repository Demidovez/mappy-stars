import { describe, expect, it } from "vitest";

import { createInitialEditorState, editorReducer } from "@/entities/project/editor/reducer";
import {
  createDefaultProjectConfig,
  mergeProjectConfig,
  parseProjectConfig,
  serializeProjectConfig,
} from "@/server/modules/editor/project-config";
import { updateEditorStateSchema } from "@/server/modules/editor/schemas";
import { toEditorState } from "@/server/modules/projects/project-serializers";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";

import type { DividerElement, EditorProject, ProjectConfig } from "@/entities/project/types";
import type { ProjectRow } from "@/server/db/types";

const DIVIDER_ID = "11111111-1111-4111-8111-111111111111";

function dividerSavePayload(builtinId: string) {
  return {
    name: "Test project",
    config: {
      width: 2480,
      height: 3508,
      posterSizePresetId: "a4" as const,
      background: {
        color: "#ffffff",
        imageId: null,
        objectFit: "cover" as const,
        objectPosition: "center" as const,
        imageVisible: true,
      },
      elements: [
        {
          id: DIVIDER_ID,
          type: "divider" as const,
          name: "Divider",
          x: 100,
          y: 200,
          width: 900,
          height: 80,
          rotation: 0,
          locked: false,
          visible: true,
          config: {
            type: "custom-shape" as const,
            color: "#ff0000",
            opacity: 100,
            pattern: DEFAULT_DIVIDER_PATTERN,
            customShape: { kind: "builtin" as const, builtinId },
          },
        },
      ],
    },
  };
}

function projectRowFromConfig(config: ProjectConfig): ProjectRow {
  const now = new Date("2026-07-02T12:00:00.000Z");

  return {
    id: "project-1",
    name: "Test project",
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

describe("editor-state save response", () => {
  it("preserves builtin divider shape through validate, merge, and db round-trip", () => {
    const dto = updateEditorStateSchema.parse(dividerSavePayload("floral-scroll-g"));

    if (!dto.config) {
      throw new Error("expected parsed config");
    }

    const merged = mergeProjectConfig(createDefaultProjectConfig(), dto.config);
    const reloaded = parseProjectConfig(serializeProjectConfig(merged));
    const response = toEditorState(projectRowFromConfig(reloaded));
    const divider = response.config.elements.find((element) => element.id === DIVIDER_ID) as DividerElement;

    expect(divider.config.type).toBe("custom-shape");
    expect(divider.config.customShape).toEqual({ kind: "builtin", builtinId: "floral-scroll-g" });
  });

  it("syncing the save response keeps the selected divider shape in editor state", () => {
    const dto = updateEditorStateSchema.parse(dividerSavePayload("floral-scroll-h"));

    if (!dto.config) {
      throw new Error("expected parsed config");
    }

    const merged = mergeProjectConfig(createDefaultProjectConfig(), dto.config);
    const reloaded = parseProjectConfig(serializeProjectConfig(merged));
    const response = toEditorState(projectRowFromConfig(reloaded));

    const baseProject: EditorProject = {
      id: response.id,
      name: response.name,
      createdAt: response.createdAt,
      updatedAt: response.updatedAt,
      config: {
        ...createDefaultProjectConfig(),
        elements: [
          {
            id: DIVIDER_ID,
            type: "divider",
            name: "Divider",
            layerOrder: 0,
            x: 100,
            y: 200,
            width: 900,
            height: 80,
            rotation: 0,
            locked: false,
            visible: true,
            config: {
              type: "solid",
              color: "#000000",
              opacity: 100,
              pattern: DEFAULT_DIVIDER_PATTERN,
            },
          },
        ],
      },
    };

    let state = createInitialEditorState(baseProject);

    state = editorReducer(state, {
      type: "updateConfig",
      elementId: DIVIDER_ID,
      patch: {
        type: "custom-shape",
        customShape: { kind: "builtin", builtinId: "floral-scroll-h" },
      },
    });

    state = editorReducer(state, {
      type: "syncProjectFromServer",
      project: response,
      selectedElementIds: [DIVIDER_ID],
    });

    const divider = state.project.config.elements[0] as DividerElement;

    expect(divider.config.type).toBe("custom-shape");
    expect(divider.config.customShape).toEqual({ kind: "builtin", builtinId: "floral-scroll-h" });
  });
});
