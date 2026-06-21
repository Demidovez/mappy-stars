import { createHmac, timingSafeEqual } from "node:crypto";

import { getAppwriteApiKey } from "@/server/appwrite/config";

export const OAUTH_STATE_COOKIE_NAME = "ms_oauth_state";

const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10;

export interface OAuthStatePayload {
  intent: "login" | "register";
  returnTo: string;
  displayName?: string;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getAppwriteApiKey()).update(encodedPayload).digest("base64url");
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

    return {
      intent: record.intent,
      returnTo: record.returnTo,
      ...(record.displayName !== undefined ? { displayName: record.displayName } : {}),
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
