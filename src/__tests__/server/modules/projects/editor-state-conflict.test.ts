import { beforeEach, describe, expect, it, vi } from "vitest";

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
    await updateEditorState("p1", "u1", { baseUpdatedAt: STORED_UPDATED_AT, name: "Renamed" });

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("writes when no baseUpdatedAt is provided (first/legacy save)", async () => {
    await updateEditorState("p1", "u1", { name: "Renamed" });

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("does not conflict when only $updatedAt advanced (background thumb write) but lastSavedAt held", async () => {
    // A thumb refresh after the last save bumped Appwrite's $updatedAt past lastSavedAt. The client's
    // base is lastSavedAt (the content-save revision), so this must still be accepted, not 409'd.
    mocks.getOwnedProject.mockResolvedValue({
      ...storedProject(),
      lastSavedAt: new Date(STORED_UPDATED_AT),
      updatedAt: new Date("2026-01-01T00:05:00.000Z"),
    });

    await updateEditorState("p1", "u1", { baseUpdatedAt: STORED_UPDATED_AT, name: "Renamed" });

    expect(mocks.update).toHaveBeenCalledTimes(1);
  });

  it("still conflicts when lastSavedAt itself advanced (another tab saved)", async () => {
    mocks.getOwnedProject.mockResolvedValue({
      ...storedProject(),
      lastSavedAt: new Date("2026-02-02T00:00:00.000Z"),
    });

    await expect(
      updateEditorState("p1", "u1", { baseUpdatedAt: STORED_UPDATED_AT, name: "Renamed" }),
    ).rejects.toMatchObject({ status: 409 });
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
