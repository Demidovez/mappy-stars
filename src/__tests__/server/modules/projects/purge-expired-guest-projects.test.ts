import { beforeEach, describe, expect, it, vi } from "vitest";

import { purgeExpiredGuestProjects } from "@/server/modules/projects/projects-service";

const mocks = vi.hoisted(() => ({
  findExpiredGuestProjects: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/server/db/repositories/projects", () => ({
  findExpiredGuestProjects: mocks.findExpiredGuestProjects,
  remove: mocks.remove,
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("purgeExpiredGuestProjects", () => {
  it("removes every expired guest project and returns the count", async () => {
    mocks.findExpiredGuestProjects.mockResolvedValue([{ id: "g1" }, { id: "g2" }]);
    mocks.remove.mockResolvedValue(undefined);

    const removed = await purgeExpiredGuestProjects();

    expect(removed).toBe(2);
    expect(mocks.remove).toHaveBeenCalledWith("g1");
    expect(mocks.remove).toHaveBeenCalledWith("g2");
  });

  it("isolates a per-project failure and still removes the rest", async () => {
    mocks.findExpiredGuestProjects.mockResolvedValue([{ id: "g1" }, { id: "g2" }, { id: "g3" }]);
    mocks.remove.mockRejectedValueOnce(new Error("appwrite down")).mockResolvedValue(undefined);

    const removed = await purgeExpiredGuestProjects();

    expect(removed).toBe(2);
    expect(mocks.remove).toHaveBeenCalledTimes(3);
  });
});
