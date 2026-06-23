import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearProjectsBackToEditorProjectId,
  markProjectsBackToEditor,
  readProjectsBackToEditorProjectId,
  resetProjectsBackToEditorPathSyncForTests,
  syncProjectsBackToEditorPath,
} from "@/shared/lib/projects-back-to-editor";

describe("syncProjectsBackToEditorPath", () => {
  const editorProjectId = "abc123";
  const editorProjectPath = `/projects/${editorProjectId}`;

  beforeEach(() => {
    sessionStorage.clear();
    resetProjectsBackToEditorPathSyncForTests();
    vi.stubGlobal("window", { sessionStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stores the editor project id when navigating from editor to projects list", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBe(editorProjectId);
  });

  it("clears the back target when opening any editor route", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");
    syncProjectsBackToEditorPath("/projects/xyz789");

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });

  it("does not set a back target when projects list was not opened from editor", () => {
    syncProjectsBackToEditorPath("/");
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });

  it("clears a stale back target when projects list opens from a non-editor route", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");
    syncProjectsBackToEditorPath("/");
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });

  it("keeps the back target when multiple components sync the same projects navigation", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBe(editorProjectId);
  });

  it("clears back target when leaving the workspace", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");
    syncProjectsBackToEditorPath("/");

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });

  it("clears back target when reopening projects after visiting home", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");
    syncProjectsBackToEditorPath("/");
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });

  it("keeps an explicit back target when projects list opens before pathname history is ready", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    markProjectsBackToEditor(editorProjectId);
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBe(editorProjectId);
  });

  it("keeps an explicit back target when sidebar projects is clicked before pathname history updates", () => {
    syncProjectsBackToEditorPath("/projects");
    markProjectsBackToEditor(editorProjectId);
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBe(editorProjectId);
  });

  it("stores the editor project id when navigating from editor with a trailing slash", () => {
    syncProjectsBackToEditorPath(`${editorProjectPath}/`);
    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBe(editorProjectId);
  });

  it("clears a stale back target after a full page reload", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");

    const storedProjectId = sessionStorage.getItem("mappy:projectsBackToEditorId");

    resetProjectsBackToEditorPathSyncForTests();
    sessionStorage.setItem("mappy:projectsBackToEditorId", storedProjectId ?? "");

    syncProjectsBackToEditorPath("/projects");

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });

  it("clears stored back target explicitly", () => {
    syncProjectsBackToEditorPath(editorProjectPath);
    syncProjectsBackToEditorPath("/projects");
    clearProjectsBackToEditorProjectId();

    expect(readProjectsBackToEditorProjectId()).toBeNull();
  });
});
