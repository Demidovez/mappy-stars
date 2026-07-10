import { describe, expect, it } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import { type EditorProject, type ProjectSummary } from "@/shared/api";
import {
  filterProjectsByQuery,
  prepareProjectsList,
  projectSummaryFromEditorState,
  shouldShowProjectsBackToEditor,
  sortProjects,
} from "@/shared/lib/projects-list-view";

const defaultIsoDate = "2026-01-01T00:00:00.000Z";
const juneIsoDate = "2026-06-01T00:00:00.000Z";

function makeProject(overrides: Partial<ProjectSummary> & Pick<ProjectSummary, "id" | "name">): ProjectSummary {
  return {
    backgroundColor: "#000000",
    createdAt: defaultIsoDate,
    elementCount: 1,
    height: 100,
    width: 100,
    starMapDate: null,
    starMapLat: null,
    starMapLon: null,
    thumbContentSignature: null,
    lastSavedAt: null,
    updatedAt: defaultIsoDate,
    ...overrides,
  };
}

describe("filterProjectsByQuery", () => {
  const projects = [makeProject({ id: "1", name: "Wedding poster" }), makeProject({ id: "2", name: "Birthday map" })];

  it("returns all projects when the query is empty", () => {
    expect(filterProjectsByQuery(projects, "   ")).toEqual(projects);
  });

  it("matches project names case-insensitively", () => {
    expect(filterProjectsByQuery(projects, "wedding")).toEqual([projects[0]]);
    expect(filterProjectsByQuery(projects, "BIRTHDAY")).toEqual([projects[1]]);
  });
});

describe("sortProjects", () => {
  const projects = [
    makeProject({
      id: "a",
      name: "Bravo",
      createdAt: "2026-01-03T00:00:00.000Z",
      updatedAt: juneIsoDate,
    }),
    makeProject({
      id: "b",
      name: "Alpha",
      createdAt: defaultIsoDate,
      updatedAt: "2026-06-03T00:00:00.000Z",
    }),
    makeProject({
      id: "c",
      name: "Charlie",
      createdAt: juneIsoDate,
      updatedAt: defaultIsoDate,
    }),
  ];

  it("sorts by updated date descending by default", () => {
    expect(sortProjects(projects, "updated-desc").map((project) => project.id)).toEqual(["b", "a", "c"]);
  });

  it("sorts by name ascending", () => {
    expect(sortProjects(projects, "name-asc").map((project) => project.id)).toEqual(["b", "a", "c"]);
  });
});

describe("prepareProjectsList", () => {
  it("filters before sorting", () => {
    const projects = [
      makeProject({ id: "1", name: "Zulu", updatedAt: defaultIsoDate }),
      makeProject({ id: "2", name: "Alpha poster", updatedAt: juneIsoDate }),
      makeProject({ id: "3", name: "Beta poster", updatedAt: "2026-03-01T00:00:00.000Z" }),
    ];

    expect(prepareProjectsList(projects, "poster", "updated-desc").map((project) => project.id)).toEqual(["2", "3"]);
  });
});

describe("projectSummaryFromEditorState", () => {
  it("maps editor state into a project summary", () => {
    const config = createDefaultProjectConfig();

    const editor: EditorProject = {
      id: "proj-1",
      name: "Untitled poster",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: juneIsoDate,
      config,
    };

    const summary = projectSummaryFromEditorState(editor);

    expect(summary).toMatchObject({
      id: "proj-1",
      name: "Untitled poster",
      width: config.width,
      height: config.height,
      backgroundColor: config.background.color,
      elementCount: config.elements.length,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: juneIsoDate,
    });
    expect(summary.starMapDate).toEqual(expect.any(String));
    expect(summary.starMapLat).toEqual(expect.any(Number));
    expect(summary.starMapLon).toEqual(expect.any(Number));
  });
});

describe("shouldShowProjectsBackToEditor", () => {
  const projects = [makeProject({ id: "proj-1", name: "Poster" })];

  it("returns false when back-to-editor id is missing", () => {
    expect(
      shouldShowProjectsBackToEditor({
        backToEditorProjectId: null,
        isGuestMode: false,
        isLoadingProjects: false,
        projects,
      }),
    ).toBe(false);
  });

  it("shows back-to-editor for guest when ids match", () => {
    expect(
      shouldShowProjectsBackToEditor({
        backToEditorProjectId: "proj-1",
        guestProjectId: "proj-1",
        isGuestMode: true,
        isLoadingProjects: false,
        projects: [],
      }),
    ).toBe(true);
  });

  it("shows back-to-editor for auth users when project is in the list", () => {
    expect(
      shouldShowProjectsBackToEditor({
        backToEditorProjectId: "proj-1",
        isGuestMode: false,
        isLoadingProjects: false,
        projects,
      }),
    ).toBe(true);
  });
});
