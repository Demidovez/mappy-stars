import { beforeEach, describe, expect, it } from "vitest";

import {
  buildOAuthFailureRedirect,
  buildOAuthSuccessRedirect,
  sanitizeOAuthReturnTo,
} from "@/server/modules/auth/oauth-redirect";

describe("oauth-redirect", () => {
  beforeEach(() => {
    process.env.SITE_URL = "https://mappy-stars.shoomit.com";
  });

  it("sanitizes same-origin return paths", () => {
    expect(sanitizeOAuthReturnTo("/editor?tab=export")).toBe("/editor?tab=export");
    expect(sanitizeOAuthReturnTo("https://mappy-stars.shoomit.com/projects")).toBe("/projects");
  });

  it("rejects external returnTo values", () => {
    expect(sanitizeOAuthReturnTo("https://evil.test/phish")).toBe("/");
  });

  it("builds success redirect with auth outcome", () => {
    expect(buildOAuthSuccessRedirect("/editor", { needsProfileName: true })).toBe(
      "https://mappy-stars.shoomit.com/editor?authOutcome=needsProfileName",
    );
    expect(buildOAuthSuccessRedirect("/")).toBe("https://mappy-stars.shoomit.com/?authOutcome=authenticated");
    expect(buildOAuthSuccessRedirect("/", undefined, "plus_checkout")).toBe(
      "https://mappy-stars.shoomit.com/?authOutcome=authenticated&pendingAction=plus_checkout",
    );
  });

  it("builds failure redirect with auth error", () => {
    expect(buildOAuthFailureRedirect("/", "oauth_failed")).toBe(
      "https://mappy-stars.shoomit.com/?authError=oauth_failed",
    );
  });
});
