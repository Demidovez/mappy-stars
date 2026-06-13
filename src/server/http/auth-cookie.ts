import { type NextResponse } from "next/server";

export const AUTH_COOKIE_NAME = "ms_session";
export const AUTH_APPWRITE_SESSION_COOKIE_NAME = "ms_appwrite_session";

/** Minimum time a user should stay signed in after closing the browser tab. */
export const AUTH_SESSION_MIN_AGE_SECONDS = 60 * 60 * 24 * 14;

const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export interface AuthCookiePayload {
  accessToken: string;
  sessionExpiresAt: string;
  sessionSecret: string;
}

function parseCookieValue(cookieHeader: string, name: string): null | string {
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();

    if (!trimmed.startsWith(`${name}=`)) {
      continue;
    }

    const value = trimmed.slice(name.length + 1);

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return null;
}

function resolveSessionCookieMaxAge(sessionExpiresAt: string): number {
  const secondsUntilExpire = Math.floor((Date.parse(sessionExpiresAt) - Date.now()) / 1000);

  if (secondsUntilExpire > 0) {
    return Math.min(secondsUntilExpire, AUTH_COOKIE_MAX_AGE_SECONDS);
  }

  return AUTH_SESSION_MIN_AGE_SECONDS;
}

export function getAuthTokenFromRequest(req: Request): null | string {
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (bearer) {
    return bearer;
  }

  const cookieHeader = req.headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  return parseCookieValue(cookieHeader, AUTH_COOKIE_NAME);
}

export function getAppwriteSessionSecretFromRequest(req: Request): null | string {
  const cookieHeader = req.headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  return parseCookieValue(cookieHeader, AUTH_APPWRITE_SESSION_COOKIE_NAME);
}

export function setAuthCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: token,
    ...cookieOptions,
    maxAge: AUTH_COOKIE_MAX_AGE_SECONDS,
  });

  return response;
}

export function setAppwriteSessionCookie(
  response: NextResponse,
  sessionSecret: string,
  sessionExpiresAt: string,
): NextResponse {
  response.cookies.set({
    name: AUTH_APPWRITE_SESSION_COOKIE_NAME,
    value: sessionSecret,
    ...cookieOptions,
    maxAge: resolveSessionCookieMaxAge(sessionExpiresAt),
  });

  return response;
}

export function setAuthCookies(response: NextResponse, payload: AuthCookiePayload): NextResponse {
  setAuthCookie(response, payload.accessToken);
  setAppwriteSessionCookie(response, payload.sessionSecret, payload.sessionExpiresAt);

  return response;
}

export function clearAuthCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    ...cookieOptions,
    maxAge: 0,
  });

  return response;
}

export function clearAppwriteSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: AUTH_APPWRITE_SESSION_COOKIE_NAME,
    value: "",
    ...cookieOptions,
    maxAge: 0,
  });

  return response;
}

export function clearAuthCookies(response: NextResponse): NextResponse {
  clearAuthCookie(response);
  clearAppwriteSessionCookie(response);

  return response;
}
