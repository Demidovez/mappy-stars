import { describe, expect, it } from "vitest";

import { type EditorProject } from "@/entities/project";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";
import {
  reconcileSelectedElementIdsAfterSave,
  resolvePostSaveSync,
  resolveProjectToPersist,
  resolveSyncedProjectAfterSave,
} from "@/shared/lib/editor-save-sync";

const SAVED_AT_EARLY = "2026-01-02T00:00:00.000Z";
const SAVED_AT_LATE = "2026-01-02T00:01:00.000Z";
const FLORAL_SCROLL_H = "floral-scroll-h";
const FLORAL_SCROLL_G = "floral-scroll-g";

function stubProject(id: string): EditorProject {
  return { id } as unknown as EditorProject;
}

describe("resolveProjectToPersist", () => {
  it("persists the caller snapshot when it is still the live document", () => {
    const project = stubProject("p1");

    expect(resolveProjectToPersist(project, project)).toBe(project);
  });

  it("prefers newer live state when the caller snapshot is stale", () => {
    const requested = stubProject("p1");
    const live = stubProject("p1");

    expect(resolveProjectToPersist(requested, live)).toBe(live);
  });
});

describe("resolvePostSaveSync", () => {
  it("syncs when local project reference is unchanged after PUT", () => {
    const project = stubProject("p1");
    const saved = { ...project, updatedAt: SAVED_AT_EARLY };

    expect(resolvePostSaveSync(project, project, saved)).toEqual({ action: "sync", saved });
  });

  it("retries when the user edited during an in-flight save", () => {
    const projectAtStart = stubProject("p1");
    const projectNow = stubProject("p1");
    const saved = { ...projectAtStart, updatedAt: SAVED_AT_EARLY };

    expect(resolvePostSaveSync(projectAtStart, projectNow, saved)).toEqual({ action: "retry" });
  });
});

describe("reconcileSelectedElementIdsAfterSave", () => {
  it("drops selection ids that the server document no longer contains", () => {
    const saved = {
      id: "p1",
      config: {
        elements: [{ id: "elem-1" }, { id: "elem-2" }],
      },
    } as unknown as EditorProject;

    expect(reconcileSelectedElementIdsAfterSave(saved, ["elem-2", "elem-missing"])).toEqual(["elem-2"]);
  });
});

describe("resolveSyncedProjectAfterSave", () => {
  const dividerId = "11111111-1111-4111-8111-111111111111";

  function dividerProject(builtinId: string, updatedAt: string): EditorProject {
    return {
      id: "project-1",
      name: "Project",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt,
      config: {
        width: 2480,
        height: 3508,
        posterSizePresetId: "a4",
        version: 1,
        background: {
          color: "#ffffff",
          imageId: null,
          objectFit: "cover",
          objectPosition: "center",
          imageVisible: true,
        },
        elements: [
          {
            id: dividerId,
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
              type: "custom-shape",
              color: "#000000",
              opacity: 100,
              pattern: DEFAULT_DIVIDER_PATTERN,
              customShape: { kind: "builtin", builtinId },
            },
          },
        ],
      },
    } as unknown as EditorProject;
  }

  it("keeps the persisted divider shape when the save response is stale", () => {
    const persisted = dividerProject(FLORAL_SCROLL_H, SAVED_AT_EARLY);
    const saved = dividerProject(FLORAL_SCROLL_G, SAVED_AT_LATE);
    const synced = resolveSyncedProjectAfterSave(persisted, saved);
    const divider = synced.config.elements[0] as { config: { customShape?: { builtinId: string } } };

    expect(divider.config.customShape?.builtinId).toBe(FLORAL_SCROLL_H);
    expect(synced.updatedAt).toBe(SAVED_AT_LATE);
  });

  it("prefers the server document when it removed elements", () => {
    const persisted = dividerProject(FLORAL_SCROLL_H, SAVED_AT_EARLY);

    const saved = {
      ...dividerProject(FLORAL_SCROLL_G, SAVED_AT_LATE),
      config: {
        ...dividerProject(FLORAL_SCROLL_G, SAVED_AT_LATE).config,
        elements: [],
      },
    } as unknown as EditorProject;

    expect(resolveSyncedProjectAfterSave(persisted, saved)).toBe(saved);
  });

  it("uses the server copy when configs match what was persisted", () => {
    const persisted = dividerProject(FLORAL_SCROLL_H, SAVED_AT_EARLY);
    const saved = dividerProject(FLORAL_SCROLL_H, SAVED_AT_LATE);

    expect(resolveSyncedProjectAfterSave(persisted, saved)).toBe(saved);
  });
});
