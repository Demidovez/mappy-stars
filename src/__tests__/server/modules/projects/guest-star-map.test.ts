import { beforeEach, describe, expect, it, vi } from "vitest";

import { getGuestStarMapSvg } from "@/server/modules/projects/star-map-service";

const mocks = vi.hoisted(() => ({
  assertGuestProject: vi.fn(),
}));

vi.mock("@/server/modules/projects/project-access", () => ({
  assertGuestProject: mocks.assertGuestProject,
  getOwnedProject: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getGuestStarMapSvg", () => {
  it("verifies the guest token before rendering (rejects an invalid token, no PII leak)", async () => {
    mocks.assertGuestProject.mockRejectedValue(new Error("forbidden"));

    await expect(getGuestStarMapSvg("project-1", "wrong-token")).rejects.toThrow();
    expect(mocks.assertGuestProject).toHaveBeenCalledWith("project-1", "wrong-token");
  });
});
