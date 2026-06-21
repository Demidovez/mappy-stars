import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readLastSeenAppVersion, writeLastSeenAppVersion } from "@/shared/lib/last-seen-app-version";

describe("lastSeenAppVersion localStorage operations", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("returns null when nothing stored", () => {
    expect(readLastSeenAppVersion()).toBeNull();
  });

  it("writes and reads a version string", () => {
    writeLastSeenAppVersion("1.2.3");
    expect(readLastSeenAppVersion()).toBe("1.2.3");
  });

  it("trims stored value", () => {
    writeLastSeenAppVersion("  1.0.0  ");
    expect(readLastSeenAppVersion()).toBe("1.0.0");
  });
});
