import { type NextResponse } from "next/server";

export const AUTH_COOKIE_NAME = "ms_session";

const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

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

export function setAuthCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE_SECONDS,
  });

  return response;
}

export function clearAuthCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
