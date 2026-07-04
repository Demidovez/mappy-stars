import { beforeEach, describe, expect, it, vi } from "vitest";

async function load() {
  return import("@/server/db/repositories/user-images-thumb-column");
}

beforeEach(() => {
  vi.resetModules();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("thumbStorageFileId column shim", () => {
  it("assumes the column is present initially", async () => {
    const m = await load();

    expect(m.isThumbStorageFileIdColumnSupported()).toBe(true);
  });

  it("ignores unrelated errors and keeps the column supported", async () => {
    const m = await load();

    expect(m.markThumbStorageFileIdColumnUnsupported(new Error("network timeout"))).toBe(false);
    expect(m.isThumbStorageFileIdColumnSupported()).toBe(true);
  });

  it("marks unsupported on the specific error, then re-probes after the TTL", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    const m = await load();
    const columnError = new Error("Unknown attribute: thumbStorageFileId");

    expect(m.markThumbStorageFileIdColumnUnsupported(columnError)).toBe(true);
    expect(m.isThumbStorageFileIdColumnSupported()).toBe(false);

    // Still treated as missing within the re-check window...
    vi.advanceTimersByTime(4 * 60 * 1000);
    expect(m.isThumbStorageFileIdColumnSupported()).toBe(false);

    // ...but probes again once it elapses (so a freshly-migrated column starts persisting).
    vi.advanceTimersByTime(2 * 60 * 1000);
    expect(m.isThumbStorageFileIdColumnSupported()).toBe(true);
  });
});
