import { AppwriteException } from "node-appwrite";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { decrementCreditsIfEnough, findById } from "@/server/db/repositories/users";

const mocks = vi.hoisted(() => ({
  getRow: vi.fn(),
  decrementRowColumn: vi.fn(),
  incrementRowColumn: vi.fn(),
}));

vi.mock("@/server/appwrite/client", () => ({
  getServerTablesDb: () => ({
    getRow: mocks.getRow,
    decrementRowColumn: mocks.decrementRowColumn,
    incrementRowColumn: mocks.incrementRowColumn,
  }),
}));

vi.mock("@/server/appwrite/config", () => ({
  getAppwriteDatabaseId: () => "db",
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("decrementCreditsIfEnough error handling", () => {
  it("returns the new balance on a successful debit", async () => {
    mocks.decrementRowColumn.mockResolvedValue({ credits: 30 });

    await expect(decrementCreditsIfEnough("u1", 10)).resolves.toBe(30);
  });

  it("returns null (insufficient) and compensates when the balance would go negative", async () => {
    mocks.decrementRowColumn.mockResolvedValue({ credits: -5 });
    mocks.incrementRowColumn.mockResolvedValue({ credits: 5 });

    await expect(decrementCreditsIfEnough("u1", 10)).resolves.toBeNull();
    // the atomic decrement is rolled back rather than left negative
    expect(mocks.incrementRowColumn).toHaveBeenCalled();
  });

  it("PROPAGATES a transport error instead of reporting false 'insufficient credits'", async () => {
    mocks.decrementRowColumn.mockRejectedValue(new AppwriteException("service unavailable", 503));

    await expect(decrementCreditsIfEnough("u1", 10)).rejects.toBeInstanceOf(AppwriteException);
    // must NOT silently compensate or swallow — the failure has to surface
    expect(mocks.incrementRowColumn).not.toHaveBeenCalled();
  });

  it("treats a missing user row (404) as null", async () => {
    mocks.decrementRowColumn.mockRejectedValue(new AppwriteException("not found", 404));

    await expect(decrementCreditsIfEnough("u1", 10)).resolves.toBeNull();
  });
});

describe("findById error handling", () => {
  it("returns null on 404", async () => {
    mocks.getRow.mockRejectedValue(new AppwriteException("not found", 404));

    await expect(findById("u1")).resolves.toBeNull();
  });

  it("propagates non-404 errors", async () => {
    mocks.getRow.mockRejectedValue(new AppwriteException("boom", 500));

    await expect(findById("u1")).rejects.toBeInstanceOf(AppwriteException);
  });
});
