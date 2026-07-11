import { beforeEach, describe, expect, it, vi } from "vitest";

import { projectEditorRevision } from "@/server/modules/projects/project-revision";
import { updateEditorState } from "@/server/modules/projects/projects-service";

const mocks = vi.hoisted(() => ({
  getOwnedProject: vi.fn(),
  update: vi.fn(),
  findById: vi.fn(),
}));

vi.mock("@/server/modules/projects/project-access", () => ({
  getOwnedProject: mocks.getOwnedProject,
  assertGuestProject: vi.fn(),
}));

vi.mock("@/server/db/repositories/projects", () => ({
  update: mocks.update,
  findById: mocks.findById,
}));

vi.mock("@/server/modules/projects/project-serializers", () => ({
  toEditorState: (project: unknown) => project,
  toProjectSummary: (project: unknown) => project,
  sortElements: (elements: unknown) => elements,
}));

// buildEditorStatePayload (on the success path) reads reusable export formats and schedules a thumb
// refresh — stub both so the write assertions don't reach Appwrite / a background render.
vi.mock("@/server/db/repositories/export-jobs", () => ({
  listReusableCompletedFormats: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/server/modules/projects/project-thumb-scheduler", () => ({
  scheduleProjectThumbRefresh: vi.fn(),
}));

const STORED_UPDATED_AT = "2026-01-01T00:00:00.000Z";

function storedProject() {
  return {
    id: "p1",
    ownerId: "u1",
    name: "Poster",
    lastSavedAt: null,
    updatedAt: new Date(STORED_UPDATED_AT),
    config: { background: { imageId: null }, elements: [] },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getOwnedProject.mockResolvedValue(storedProject());
  mocks.update.mockResolvedValue(undefined);
  mocks.findById.mockResolvedValue(storedProject());
});

describe("updateEditorState optimistic concurrency", () => {
  it("rejects with a conflict when baseUpdatedAt no longer matches (no write)", async () => {
    await expect(updateEditorState("p1", "u1", { baseUpdatedAt: "2020-01-01T00:00:00.000Z" })).rejects.toMatchObject({
      status: 409,
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("writes when baseUpdatedAt matches the stored revision", async () => {
    const project = storedProject();

    await updateEditorState("p1", "u1", { baseUpdatedAt: projectEditorRevision(project), name: "Renamed" });

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("writes when no baseUpdatedAt is provided (first/legacy save)", async () => {
    await updateEditorState("p1", "u1", { name: "Renamed" });

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("does not conflict when only $updatedAt advanced after a background thumb write", async () => {
    // Without the optional lastSavedAt column, a thumb refresh still bumps Appwrite's $updatedAt.
    // The state fingerprint remains unchanged, so this must be accepted rather than 409'd.
    mocks.getOwnedProject.mockResolvedValue({
      ...storedProject(),
      updatedAt: new Date("2026-01-01T00:05:00.000Z"),
    });

    await updateEditorState("p1", "u1", {
      baseUpdatedAt: projectEditorRevision(storedProject()),
      name: "Renamed",
    });

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("still conflicts when lastSavedAt itself advanced (another tab saved)", async () => {
    mocks.getOwnedProject.mockResolvedValue({
      ...storedProject(),
      lastSavedAt: new Date("2026-02-02T00:00:00.000Z"),
    });

    await expect(
      updateEditorState("p1", "u1", { baseUpdatedAt: projectEditorRevision(storedProject()), name: "Renamed" }),
    ).rejects.toMatchObject({ status: 409 });
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
