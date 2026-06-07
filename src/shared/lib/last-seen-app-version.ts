/** localStorage: last product changelog version the user acknowledged in the editor. */
export const LAST_SEEN_APP_VERSION_KEY = "last_seen_app_version";

export function readLastSeenAppVersion(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(LAST_SEEN_APP_VERSION_KEY);

    if (raw === null || raw.trim() === "") {
      return null;
    }

    return raw.trim();
  } catch {
    return null;
  }
}

export function writeLastSeenAppVersion(version: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(LAST_SEEN_APP_VERSION_KEY, version.trim());
  } catch {
    /* ignore quota / private mode */
  }
}
