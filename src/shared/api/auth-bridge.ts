import { getApiBaseUrl } from "./api-base-url";
import { ApiRequestError, toErrorMessage } from "./http-error";

import type { ApiUser, AuthResponse } from "./types";

export type AuthBridgeSession = {
  accessToken: string;
  user: ApiUser;
};

type AuthBridgeHandlers = {
  getSession: () => AuthBridgeSession | null;
  applySession: (session: AuthBridgeSession) => void;
  clearSession: () => void;
};

let handlers: AuthBridgeHandlers | null = null;
let refreshInFlight: Promise<AuthBridgeSession> | null = null;

export function registerAuthSessionBridge(next: AuthBridgeHandlers): void {
  handlers = next;
}

export function unregisterAuthSessionBridge(): void {
  handlers = null;
  refreshInFlight = null;
}

function getHandlers(): AuthBridgeHandlers {
  if (!handlers) {
    throw new Error("Auth bridge is not registered");
  }

  return handlers;
}

async function parseJsonOrThrow(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json") && response.status !== 204) {
    return response.json();
  }

  return null;
}

/**
 * POST /auth/refresh using HttpOnly cookie (credentials). No refresh token in JSON.
 */
export async function postRefreshViaCookie(): Promise<AuthResponse> {
  const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    cache: "no-store",
  });

  const body = await parseJsonOrThrow(response);

  if (!response.ok) {
    throw new ApiRequestError(
      toErrorMessage(body, response.statusText || "Request failed"),
      response.status,
      body,
    );
  }

  return body as AuthResponse;
}

/**
 * One-time migration: older clients stored refreshToken in localStorage.
 */
export async function postRefreshWithLegacyBody(
  refreshToken: string,
): Promise<AuthResponse> {
  const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });

  const body = await parseJsonOrThrow(response);

  if (!response.ok) {
    throw new ApiRequestError(
      toErrorMessage(body, response.statusText || "Request failed"),
      response.status,
      body,
    );
  }

  return body as AuthResponse;
}

export async function refreshSessionSingleFlight(): Promise<AuthBridgeSession> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const h = getHandlers();
    const current = h.getSession();

    if (!current) {
      throw new Error("Not authenticated");
    }

    try {
      const auth = await postRefreshViaCookie();

      const next: AuthBridgeSession = {
        accessToken: auth.accessToken,
        user: auth.user,
      };

      h.applySession(next);

      return next;
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) {
        h.clearSession();
      }

      throw e;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function authorizedFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const h = getHandlers();

  const mergeAuth = (accessToken: string): RequestInit => {
    const headers = new Headers(init.headers ?? undefined);

    headers.set("Authorization", `Bearer ${accessToken}`);

    return { ...init, headers, credentials: "include" };
  };

  let session = h.getSession();

  if (!session) {
    throw new Error("Not authenticated");
  }

  let response = await fetch(input, mergeAuth(session.accessToken));

  if (response.status === 401) {
    await refreshSessionSingleFlight();
    session = h.getSession();

    if (!session) {
      throw new Error("Not authenticated");
    }

    response = await fetch(input, mergeAuth(session.accessToken));
  }

  return response;
}
