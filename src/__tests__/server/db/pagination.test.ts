import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ listRows: vi.fn() }));

vi.mock("@/server/appwrite/client", () => ({
  getServerTablesDb: () => ({ listRows: mocks.listRows }),
}));

const { listAllRows } = await import("@/server/db/pagination");

function page(ids: string[]) {
  return { rows: ids.map((id) => ({ $id: id })), total: 0 };
}

function fullPage(prefix: string) {
  return page(Array.from({ length: 100 }, (_, i) => `${prefix}${i}`));
}

function allQueryStrings(): string[] {
  return mocks.listRows.mock.calls.flatMap((call) => (call[0] as { queries: string[] }).queries);
}

function queriesForCall(index: number): string[] {
  const call = mocks.listRows.mock.calls[index];

  return call ? (call[0] as { queries: string[] }).queries : [];
}

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("listAllRows", () => {
  it("returns a single partial page without a second request", async () => {
    mocks.listRows.mockResolvedValueOnce(page(["a", "b", "c"]));

    const rows = await listAllRows({ databaseId: "db", tableId: "t" });

    expect(rows.map((r) => r.$id)).toEqual(["a", "b", "c"]);
    expect(mocks.listRows).toHaveBeenCalledTimes(1);
  });

  it("paginates with cursorAfter (never offset) and accumulates all pages", async () => {
    mocks.listRows.mockResolvedValueOnce(fullPage("a")).mockResolvedValueOnce(page(["b0", "b1"]));

    const rows = await listAllRows({ databaseId: "db", tableId: "t" });

    expect(rows).toHaveLength(102);
    expect(mocks.listRows).toHaveBeenCalledTimes(2);

    const firstQueries = queriesForCall(0);
    const secondQueries = queriesForCall(1);

    // First request has no cursor; the second anchors on the last id of the first page.
    expect(firstQueries.some((q) => q.includes("cursorAfter"))).toBe(false);
    expect(secondQueries.some((q) => q.includes("cursorAfter") && q.includes("a99"))).toBe(true);

    // No query anywhere uses offset (the degrading scan we replaced).
    expect(allQueryStrings().some((q) => q.includes("offset"))).toBe(false);
  });

  it("preserves caller queries on every page", async () => {
    mocks.listRows.mockResolvedValueOnce(page(["only"]));

    await listAllRows({ databaseId: "db", tableId: "t", queries: ["CUSTOM_FILTER"] });

    expect(queriesForCall(0)).toContain("CUSTOM_FILTER");
  });

  it("stops at the safety cap and warns instead of looping unbounded", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    // Always a full page → the loop only stops when it hits the row cap.
    mocks.listRows.mockImplementation(() => Promise.resolve(fullPage("r")));

    const rows = await listAllRows({ databaseId: "db", tableId: "t" });

    expect(rows.length).toBe(10_000);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("cap"));
  });
});
