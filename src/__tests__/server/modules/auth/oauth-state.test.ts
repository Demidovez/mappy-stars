import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createOAuthStateCookieValue,
  generateOAuthNonce,
  oauthNoncesMatch,
  parseOAuthStateCookieValue,
} from "@/server/modules/auth/oauth-state";

describe("oauth-state", () => {
  beforeEach(() => {
    process.env.APPWRITE_API_KEY = "test-api-key";
    delete process.env.OAUTH_STATE_SECRET;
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

  it("round-trips the anti-csrf nonce", () => {
    const payload = {
      intent: "login" as const,
      nonce: generateOAuthNonce(),
      returnTo: "/",
    };

    const cookieValue = createOAuthStateCookieValue(payload);

    expect(parseOAuthStateCookieValue(cookieValue)).toEqual(payload);
  });

  it("matches nonces only when both are present and equal", () => {
    const nonce = generateOAuthNonce();

    expect(oauthNoncesMatch(nonce, nonce)).toBe(true);
    expect(oauthNoncesMatch(nonce, generateOAuthNonce())).toBe(false);
    expect(oauthNoncesMatch(nonce, undefined)).toBe(false);
    expect(oauthNoncesMatch(undefined, nonce)).toBe(false);
    expect(oauthNoncesMatch("", "")).toBe(false);
  });

  it("signs with a dedicated secret when OAUTH_STATE_SECRET is set", () => {
    process.env.OAUTH_STATE_SECRET = "dedicated-secret";

    const cookieValue = createOAuthStateCookieValue({ intent: "login", returnTo: "/" });

    delete process.env.OAUTH_STATE_SECRET;

    // Signed with the dedicated secret; the API-key fallback must reject it.
    expect(parseOAuthStateCookieValue(cookieValue)).toBeNull();
  });

  it("throws in production when OAUTH_STATE_SECRET is unset (no API-key fallback)", () => {
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.OAUTH_STATE_SECRET;

    try {
      expect(() => createOAuthStateCookieValue({ intent: "login", returnTo: "/" })).toThrow(/OAUTH_STATE_SECRET/);
    } finally {
      vi.unstubAllEnvs();
    }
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
