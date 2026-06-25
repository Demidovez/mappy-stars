import { describe, expect, it } from "vitest";

import { ApiRequestError } from "@/shared/api/http-error";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";
import {
  canCreateMoreProjects,
  FREE_MAX_PROJECTS,
  isProjectQuotaExceededError,
  userHasUnlimitedProjects,
} from "@/shared/lib/projects-limits";

describe("projects-limits (client)", () => {
  it("defines Free project limit", () => {
    expect(FREE_MAX_PROJECTS).toBe(1);
  });

  it("detects unlimited tiers", () => {
    expect(userHasUnlimitedProjects("PLUS")).toBe(true);
    expect(userHasUnlimitedProjects("PRO")).toBe(true);
    expect(userHasUnlimitedProjects("FREE")).toBe(false);
  });

  it("gates project creation by tier and count", () => {
    expect(canCreateMoreProjects("FREE", 0)).toBe(true);
    expect(canCreateMoreProjects("FREE", 1)).toBe(false);
    expect(canCreateMoreProjects("PLUS", 5)).toBe(true);
  });

  it("recognizes project quota API errors", () => {
    const err = new ApiRequestError("quota", 400, { code: API_ERROR.PROJECT_QUOTA_EXCEEDED });

    expect(isProjectQuotaExceededError(err)).toBe(true);
    expect(isProjectQuotaExceededError(new Error("other"))).toBe(false);
  });
});
