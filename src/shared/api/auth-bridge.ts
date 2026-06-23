import type { ApiUser } from "./types";

export type AuthBridgeSession = {
  accessToken: string;
  user: ApiUser;
};

type AuthBridgeHandlers = {
  applySession: (session: AuthBridgeSession) => void;
  clearSession: () => void;
  getSession: () => AuthBridgeSession | null;
  refreshSession: () => Promise<AuthBridgeSession>;
  whenReady: () => Promise<void>;
};

let handlers: AuthBridgeHandlers | null = null;
let refreshInFlight: null | Promise<AuthBridgeSession> = null;

export function registerAuthSessionBridge(next: AuthBridgeHandlers): void {
  handlers = next;
}

export function unregisterAuthSessionBridge(): void {
  handlers = null;
  refreshInFlight = null;
}

export async function whenAuthReady(): Promise<void> {
  await getHandlers().whenReady();
}

function getHandlers(): AuthBridgeHandlers {
  if (!handlers) {
    throw new Error("Auth bridge is not registered");
  }

  return handlers;
}

export async function refreshSessionSingleFlight(): Promise<AuthBridgeSession> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  const runRefresh = async (): Promise<AuthBridgeSession> => {
    const h = getHandlers();

    try {
      const next = await h.refreshSession();

      h.applySession(next);

      return next;
    } catch (error) {
      h.clearSession();

      throw error;
    }
  };

  refreshInFlight = runRefresh().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function authorizedFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const h = getHandlers();

  const mergeAuth = (accessToken: string): RequestInit => {
    const headers = new Headers(init.headers ?? undefined);

    headers.set("Authorization", `Bearer ${accessToken}`);

    return { ...init, headers, credentials: "include" };
  };

  let session = h.getSession();

  if (!session) {
    await h.whenReady();
    session = h.getSession();
  }

  if (!session) {
    try {
      session = await refreshSessionSingleFlight();
    } catch {
      throw new Error("Not authenticated");
    }
  }

  let response = await fetch(input, mergeAuth(session.accessToken));

  if (response.status === 401) {
    try {
      await refreshSessionSingleFlight();
    } catch {
      h.clearSession();
      throw new Error("Not authenticated");
    }

    session = h.getSession();

    if (!session) {
      h.clearSession();
      throw new Error("Not authenticated");
    }

    response = await fetch(input, mergeAuth(session.accessToken));

    if (response.status === 401) {
      h.clearSession();
      throw new Error("Not authenticated");
    }
  }

  return response;
}
