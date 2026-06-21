import { describe, expect, it } from "vitest";

import { resolveOAuthReturnAction } from "@/widgets/auth-modal/AuthOAuthReturnHandler";

describe("resolveOAuthReturnAction", () => {
  it("waits for session before handling a successful OAuth outcome", () => {
    const action = resolveOAuthReturnAction(
      { authOutcome: "needsProfileName" },
      { isAuthenticated: false, hasSession: false },
    );

    expect(action).toEqual({ type: "wait-for-session" });
  });

  it("opens profile name step after session is available", () => {
    const action = resolveOAuthReturnAction(
      { authOutcome: "needsProfileName" },
      { isAuthenticated: true, hasSession: true },
    );

    expect(action).toEqual({ type: "show-success", initialStep: "profileName" });
  });

  it("handles OAuth errors without waiting for session", () => {
    const action = resolveOAuthReturnAction(
      { authError: "oauth_failed" },
      { isAuthenticated: false, hasSession: false },
    );

    expect(action).toEqual({ type: "show-error", authErrorKey: "authOAuthFailed" });
  });
});
