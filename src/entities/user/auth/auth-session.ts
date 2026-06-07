import { ApiRequestError, type AuthResponse, refreshSession, refreshSessionWithLegacyToken } from "@/shared/api";

import { type AuthSession } from "./auth-types";

export const SESSION_KEY = "mappy-stars-session";

export function persistSession(session: AuthSession | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (!session) {
    window.localStorage.removeItem(SESSION_KEY);

    return;
  }

  window.localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      accessToken: session.accessToken,
      user: session.user,
    }),
  );
}

export function toSession(response: AuthResponse): AuthSession {
  return {
    accessToken: response.accessToken,
    user: response.user,
  };
}

/** Parses a persisted session blob; returns null when the stored JSON is unusable. */
export function parseStoredSession(raw: string): null | { fallback: AuthSession; legacyRefresh: string | undefined } {
  try {
    const parsed = JSON.parse(raw) as AuthSession & { refreshToken?: string };
    const rt = (parsed as { refreshToken?: string }).refreshToken;

    return {
      fallback: { accessToken: parsed.accessToken, user: parsed.user },
      legacyRefresh: typeof rt === "string" && rt.trim() ? rt.trim() : undefined,
    };
  } catch {
    return null;
  }
}

/** Refreshes the session, falling back to a legacy refresh token on a 401. */
export async function refreshWithLegacyFallback(legacyRefresh: string | undefined): Promise<AuthResponse> {
  try {
    return await refreshSession();
  } catch (e) {
    if (legacyRefresh && e instanceof ApiRequestError && e.status === 401) {
      return await refreshSessionWithLegacyToken(legacyRefresh);
    }

    throw e;
  }
}
