import { describe, expect, it } from "vitest";

import { type EditorProject } from "@/entities/project";
import { resolvePostSaveSync, resolveProjectToPersist } from "@/shared/lib/editor-save-sync";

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
    const saved = { ...project, updatedAt: "2026-01-02T00:00:00.000Z" };

    expect(resolvePostSaveSync(project, project, saved)).toEqual({ action: "sync", saved });
  });

  it("retries when the user edited during an in-flight save", () => {
    const projectAtStart = stubProject("p1");
    const projectNow = stubProject("p1");
    const saved = { ...projectAtStart, updatedAt: "2026-01-02T00:00:00.000Z" };

    expect(resolvePostSaveSync(projectAtStart, projectNow, saved)).toEqual({ action: "retry" });
  });
});
