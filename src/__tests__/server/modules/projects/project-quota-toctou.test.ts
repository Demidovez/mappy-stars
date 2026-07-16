import { beforeEach, describe, expect, it, vi } from "vitest";

import { createForUser } from "@/server/modules/projects/projects-service";

const mocks = vi.hoisted(() => ({
  countByOwner: vi.fn(),
  insert: vi.fn(),
  findById: vi.fn(),
  getOwnedProject: vi.fn(),
}));

vi.mock("@/server/db/repositories/projects", () => ({
  countByOwner: mocks.countByOwner,
  insert: mocks.insert,
}));

vi.mock("@/server/modules/users/users-service", () => ({
  findById: mocks.findById,
}));

vi.mock("@/server/modules/projects/project-access", () => ({
  getOwnedProject: mocks.getOwnedProject,
  assertGuestProject: vi.fn(),
}));

vi.mock("@/server/modules/projects/project-serializers", () => ({
  toEditorState: (project: unknown) => project,
  toProjectSummary: (project: unknown) => project,
  sortElements: (elements: unknown) => elements,
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createForUser project-quota TOCTOU", () => {
  it("serializes concurrent creates so a FREE user (limit 1) can't exceed the quota", async () => {
    let inserted = 0;

    mocks.findById.mockResolvedValue({ subscriptionTier: "FREE" });
    mocks.countByOwner.mockImplementation(() => Promise.resolve(inserted));
    mocks.insert.mockImplementation(() => {
      inserted += 1;

      return Promise.resolve({ id: `p${inserted}`, config: { elements: [] } });
    });
    mocks.getOwnedProject.mockResolvedValue({ id: "p", config: { elements: [] } });

    const results = await Promise.allSettled([createForUser("u1", {}), createForUser("u1", {})]);

    // Exactly one insert; the second concurrent request re-reads the updated count and is rejected.
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
  });
});
