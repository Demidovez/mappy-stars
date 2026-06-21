import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  clearGuestProjectToken,
  guestProjectTokenStorageKey,
  readGuestProjectToken,
  writeGuestProjectToken,
} from "@/shared/lib/guest-project-token";

describe("guestProjectTokenStorageKey", () => {
  it("returns storage key prefixed with project id", () => {
    expect(guestProjectTokenStorageKey("proj-123")).toBe("mappy:guestProjectToken:proj-123");
  });
});

describe("sessionStorage operations", () => {
  const projectId = "test-project-123";

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("returns null for missing token", () => {
    expect(readGuestProjectToken(projectId)).toBeNull();
  });

  it("writes and reads a token", () => {
    writeGuestProjectToken(projectId, "my-token-value");
    expect(readGuestProjectToken(projectId)).toBe("my-token-value");
  });

  it("clears a stored token", () => {
    writeGuestProjectToken(projectId, "my-token");
    clearGuestProjectToken(projectId);
    expect(readGuestProjectToken(projectId)).toBeNull();
  });

  it("returns null for whitespace-only token", () => {
    writeGuestProjectToken(projectId, "   ");
    expect(readGuestProjectToken(projectId)).toBeNull();
  });
});
