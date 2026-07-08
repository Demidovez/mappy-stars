import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  readCurrentGuestProjectAccess,
  resetCurrentGuestProjectAccessCacheForTests,
} from "@/shared/lib/guest-project-access";
import { writeGuestProjectToken } from "@/shared/lib/guest-project-token";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";

describe("readCurrentGuestProjectAccess", () => {
  const projectId = "guest-project-123";

  beforeEach(() => {
    window.sessionStorage.clear();
    resetCurrentGuestProjectAccessCacheForTests();
  });

  afterEach(() => {
    window.sessionStorage.clear();
    resetCurrentGuestProjectAccessCacheForTests();
  });

  it("returns null when last project id is missing", () => {
    writeGuestProjectToken(projectId, "guest-token");

    expect(readCurrentGuestProjectAccess()).toBeNull();
  });

  it("returns null when guest token is missing", () => {
    window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, projectId);

    expect(readCurrentGuestProjectAccess()).toBeNull();
  });

  it("returns project id and token when both are present", () => {
    window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, projectId);
    writeGuestProjectToken(projectId, "guest-token");

    expect(readCurrentGuestProjectAccess()).toEqual({
      projectId,
      guestToken: "guest-token",
    });
  });

  it("returns a stable snapshot reference when values are unchanged", () => {
    window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, projectId);
    writeGuestProjectToken(projectId, "guest-token");

    const first = readCurrentGuestProjectAccess();
    const second = readCurrentGuestProjectAccess();

    expect(first).toBe(second);
  });
});
