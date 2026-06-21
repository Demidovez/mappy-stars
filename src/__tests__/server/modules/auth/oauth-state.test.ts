import { beforeEach, describe, expect, it } from "vitest";

import { createOAuthStateCookieValue, parseOAuthStateCookieValue } from "@/server/modules/auth/oauth-state";

describe("oauth-state", () => {
  beforeEach(() => {
    process.env.APPWRITE_API_KEY = "test-api-key";
  });

  it("round-trips oauth state payload", () => {
    const payload = {
      displayName: "Jane Doe",
      intent: "register" as const,
      returnTo: "/editor",
    };

    const cookieValue = createOAuthStateCookieValue(payload);

    expect(parseOAuthStateCookieValue(cookieValue)).toEqual(payload);
  });

  it("rejects tampered oauth state cookie", () => {
    const cookieValue = createOAuthStateCookieValue({
      intent: "login",
      returnTo: "/",
    });

    expect(parseOAuthStateCookieValue(`${cookieValue}x`)).toBeNull();
  });

  it("rejects invalid cookie values", () => {
    expect(parseOAuthStateCookieValue("bad.value")).toBeNull();
    expect(parseOAuthStateCookieValue(undefined)).toBeNull();
  });
});
