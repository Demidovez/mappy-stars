import { NextResponse } from "next/server";

import { clearAuthCookies, setAuthCookies } from "@/server/http/auth-cookie";
import { ConflictError, withErrorHandling } from "@/server/http/errors";
import {
  completeGoogleOAuth,
  resolveGoogleOAuthFailureRedirect,
  resolveGoogleOAuthRedirect,
  sanitizeGoogleOAuthReturnTo,
} from "@/server/modules/auth/auth-service";
import {
  clearOAuthStateCookieOptions,
  OAUTH_STATE_COOKIE_NAME,
  oauthNoncesMatch,
  parseOAuthStateCookieValue,
} from "@/server/modules/auth/oauth-state";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function readOAuthState(req: Request) {
  const cookieHeader = req.headers.get("cookie") ?? "";

  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${OAUTH_STATE_COOKIE_NAME}=`));

  if (!match) {
    return null;
  }

  const rawValue = match.slice(OAUTH_STATE_COOKIE_NAME.length + 1);

  try {
    return parseOAuthStateCookieValue(decodeURIComponent(rawValue));
  } catch {
    return parseOAuthStateCookieValue(rawValue);
  }
}

function clearOAuthStateCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: OAUTH_STATE_COOKIE_NAME,
    value: "",
    ...clearOAuthStateCookieOptions(),
  });

  return response;
}

function redirectWithClearedState(location: string): NextResponse {
  return clearOAuthStateCookie(NextResponse.redirect(location));
}

export const GET = withErrorHandling(async (req: Request) => {
  const url = new URL(req.url);
  const oauthState = readOAuthState(req);
  const returnTo = sanitizeGoogleOAuthReturnTo(oauthState?.returnTo);

  if (url.searchParams.get("error")) {
    return redirectWithClearedState(resolveGoogleOAuthFailureRedirect(returnTo, "oauth_failed"));
  }

  // Require the signed state cookie set when this browser began the flow and
  // verify its nonce against Appwrite's echoed `state` param. Without this an
  // attacker could feed a victim a callback URL carrying the attacker's
  // userId+secret and log them into the attacker's account (login CSRF).
  const returnedNonce = url.searchParams.get("state")?.trim();

  if (!oauthState || !oauthNoncesMatch(returnedNonce, oauthState.nonce)) {
    return redirectWithClearedState(resolveGoogleOAuthFailureRedirect(returnTo, "oauth_failed"));
  }

  const userId = url.searchParams.get("userId")?.trim();
  const secret = url.searchParams.get("secret")?.trim();

  if (!userId || !secret) {
    return redirectWithClearedState(resolveGoogleOAuthFailureRedirect(returnTo, "oauth_failed"));
  }

  const intent = oauthState.intent;

  try {
    const pack = await completeGoogleOAuth({
      displayName: oauthState.displayName,
      intent,
      secret,
      userId,
    });

    const response = redirectWithClearedState(resolveGoogleOAuthRedirect(returnTo, pack, oauthState.pendingAction));

    setAuthCookies(response, {
      accessToken: pack.accessToken,
      sessionExpiresAt: pack.sessionExpiresAt,
      sessionSecret: pack.sessionSecret,
    });

    return response;
  } catch (error) {
    if (error instanceof ConflictError && error.code === API_ERROR.ACCOUNT_EMAIL_LINKED) {
      return clearAuthCookies(
        redirectWithClearedState(resolveGoogleOAuthFailureRedirect(returnTo, "account_email_linked")),
      );
    }

    throw error;
  }
});
