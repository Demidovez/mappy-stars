/** Cached auth state for optimistic header UI (no tokens). */
export const AUTH_HINT_KEY = "mappy-stars-auth-hint";

export type AuthHint = "authenticated" | "guest";

export function readAuthHint(): AuthHint {
  if (typeof window === "undefined") {
    return "guest";
  }

  return localStorage.getItem(AUTH_HINT_KEY) === "authenticated" ? "authenticated" : "guest";
}

export function writeAuthHint(hint: AuthHint): void {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(AUTH_HINT_KEY, hint);
}
