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
