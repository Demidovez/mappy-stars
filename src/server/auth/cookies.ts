import type { NextResponse } from "next/server";

export const REFRESH_COOKIE_PATH = "/api/auth";

const DEFAULT_REFRESH_COOKIE_NAME = "mappy_refresh";
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60; // NextResponse maxAge is SECONDS.

type SameSite = "lax" | "none" | "strict";

function cookieName(): string {
  return process.env.REFRESH_COOKIE_NAME ?? DEFAULT_REFRESH_COOKIE_NAME;
}

function resolveSecure(sameSite: SameSite): boolean {
  const explicit = process.env.REFRESH_COOKIE_SECURE;
  const secure = explicit === "true" || (explicit !== "false" && process.env.NODE_ENV === "production");

  return sameSite === "none" ? true : secure;
}

function resolveSameSite(): SameSite {
  const raw = (process.env.REFRESH_COOKIE_SAME_SITE ?? "lax").toLowerCase();

  if (raw === "strict" || raw === "none") {
    return raw;
  }

  return "lax";
}

export function setRefreshTokenCookie(res: NextResponse, token: string): void {
  const sameSite = resolveSameSite();

  res.cookies.set({
    name: cookieName(),
    value: token,
    httpOnly: true,
    secure: resolveSecure(sameSite),
    sameSite,
    path: REFRESH_COOKIE_PATH,
    maxAge: REFRESH_TTL_SECONDS,
  });
}

export function clearRefreshTokenCookie(res: NextResponse): void {
  res.cookies.set({
    name: cookieName(),
    value: "",
    path: REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
}

export function readRefreshTokenFromRequest(req: Request, bodyToken?: string): string | undefined {
  const name = cookieName();
  const header = req.headers.get("cookie") ?? "";

  for (const part of header.split(";")) {
    const idx = part.indexOf("=");

    if (idx === -1) {
      continue;
    }

    const key = part.slice(0, idx).trim();

    if (key === name) {
      const value = decodeURIComponent(part.slice(idx + 1).trim());

      if (value) {
        return value;
      }
    }
  }

  if (typeof bodyToken === "string" && bodyToken.trim()) {
    return bodyToken;
  }

  return undefined;
}
