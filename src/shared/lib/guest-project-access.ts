import { readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { readLastEditorProjectId } from "@/shared/lib/last-editor-project-id";

export type GuestProjectAccess = {
  guestToken: string;
  projectId: string;
};

const listeners = new Set<() => void>();

let cachedAccess: GuestProjectAccess | null = null;

export function resetCurrentGuestProjectAccessCacheForTests(): void {
  cachedAccess = null;
}

export function subscribeCurrentGuestProjectAccess(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function notifyCurrentGuestProjectAccessChanged(): void {
  cachedAccess = null;
  listeners.forEach((listener) => listener());
}

export function readCurrentGuestProjectAccess(): GuestProjectAccess | null {
  const projectId = readLastEditorProjectId();

  if (!projectId) {
    cachedAccess = null;

    return null;
  }

  const guestToken = readGuestProjectToken(projectId);

  if (!guestToken) {
    cachedAccess = null;

    return null;
  }

  if (cachedAccess?.projectId === projectId && cachedAccess.guestToken === guestToken) {
    return cachedAccess;
  }

  cachedAccess = { projectId, guestToken };

  return cachedAccess;
}
