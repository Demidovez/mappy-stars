const PREFIX = "mappy:guestProjectToken:";

export function guestProjectTokenStorageKey(projectId: string): string {
  return `${PREFIX}${projectId}`;
}

export function readGuestProjectToken(projectId: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(
      guestProjectTokenStorageKey(projectId),
    );

    const v = typeof raw === "string" ? raw.trim() : "";

    return v.length > 0 ? v : null;
  } catch {
    return null;
  }
}

export function writeGuestProjectToken(projectId: string, token: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      guestProjectTokenStorageKey(projectId),
      token,
    );
  } catch {
    // ignore quota / private mode
  }
}

export function clearGuestProjectToken(projectId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(guestProjectTokenStorageKey(projectId));
  } catch {
    // ignore
  }
}
