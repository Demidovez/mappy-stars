import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { getEnv } from "@/server/config/env";

export const OAUTH_STATE_COOKIE_NAME = "ms_oauth_state";

const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10;

export interface OAuthStatePayload {
  intent: "login" | "register";
  returnTo: string;
  displayName?: string;
  /** Random anti-CSRF nonce, echoed back via Appwrite's success URL `state` param. */
  nonce?: string;
  /** Resume client flow after OAuth, e.g. Plus checkout. */
  pendingAction?: "plus_checkout";
}

/** Random URL-safe nonce that binds an OAuth callback to the browser that started it. */
export function generateOAuthNonce(): string {
  return randomBytes(24).toString("base64url");
}

/**
 * Timing-safe compare for the OAuth nonce. Returns false unless both values are
 * present and identical.
 */
export function oauthNoncesMatch(left: null | string | undefined, right: null | string | undefined): boolean {
  if (!left || !right) {
    return false;
  }

  const a = Buffer.from(left);
  const b = Buffer.from(right);

  return a.length === b.length && timingSafeEqual(a, b);
}

/** Fixed key for local dev only, so OAuth works without extra env setup. Never used in production. */
const DEV_OAUTH_STATE_SECRET = "dev-only-oauth-state-secret";

/**
 * Dedicated HMAC key for signing the OAuth-state cookie. Must be an isolated secret —
 * never the Appwrite admin API key (that would reuse a high-value secret across trust
 * boundaries and couple its rotation to auth). Required in production; a fixed dev-only
 * fallback keeps local development working without configuration (M7).
 */
function getStateSigningKey(): string {
  const secret = getEnv("OAUTH_STATE_SECRET")?.trim();

  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("OAUTH_STATE_SECRET is required in production (do not fall back to the Appwrite API key)");
  }

  return DEV_OAUTH_STATE_SECRET;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getStateSigningKey()).update(encodedPayload).digest("base64url");
}

function encodePayload(payload: OAuthStatePayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(encodedPayload: string): null | OAuthStatePayload {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));

    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }

    const record = parsed as Record<string, unknown>;

    if (record.intent !== "login" && record.intent !== "register") {
      return null;
    }

    if (typeof record.returnTo !== "string" || !record.returnTo.startsWith("/")) {
      return null;
    }

    if (record.displayName !== undefined && typeof record.displayName !== "string") {
      return null;
    }

    if (record.nonce !== undefined && typeof record.nonce !== "string") {
      return null;
    }

    if (record.pendingAction !== undefined && record.pendingAction !== "plus_checkout") {
      return null;
    }

    return {
      intent: record.intent,
      returnTo: record.returnTo,
      ...(record.displayName !== undefined ? { displayName: record.displayName } : {}),
      ...(record.nonce !== undefined ? { nonce: record.nonce } : {}),
      ...(record.pendingAction !== undefined ? { pendingAction: record.pendingAction } : {}),
    };
  } catch {
    return null;
  }
}

export function createOAuthStateCookieValue(payload: OAuthStatePayload): string {
  const encodedPayload = encodePayload(payload);
  const signature = signPayload(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function parseOAuthStateCookieValue(value: null | string | undefined): null | OAuthStatePayload {
  if (!value) {
    return null;
  }

  const separatorIndex = value.lastIndexOf(".");

  if (separatorIndex <= 0) {
    return null;
  }

  const encodedPayload = value.slice(0, separatorIndex);
  const signature = value.slice(separatorIndex + 1);
  const expectedSignature = signPayload(encodedPayload);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }

  return decodePayload(encodedPayload);
}

export function getOAuthStateCookieOptions() {
  return {
    httpOnly: true,
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export function clearOAuthStateCookieOptions() {
  return {
    ...getOAuthStateCookieOptions(),
    maxAge: 0,
  };
}
