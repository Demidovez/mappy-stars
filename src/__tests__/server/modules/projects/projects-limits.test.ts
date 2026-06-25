import { describe, expect, it } from "vitest";

import { SubscriptionTier } from "@/server/modules/common/enums";
import { canOwnMoreProjects, FREE_MAX_PROJECTS } from "@/server/modules/projects/projects-limits";

describe("projects-limits", () => {
  it("defines Free project limit", () => {
    expect(FREE_MAX_PROJECTS).toBe(1);
  });

  it("allows Free users to create their first project", () => {
    expect(canOwnMoreProjects(SubscriptionTier.Free, 0)).toBe(true);
  });

  it("blocks Free users at the project limit", () => {
    expect(canOwnMoreProjects(SubscriptionTier.Free, 1)).toBe(false);
  });

  it("allows Plus and Pro users regardless of count", () => {
    expect(canOwnMoreProjects(SubscriptionTier.Plus, 100)).toBe(true);
    expect(canOwnMoreProjects(SubscriptionTier.Pro, 100)).toBe(true);
  });
});
