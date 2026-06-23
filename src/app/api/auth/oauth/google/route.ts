import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { sanitizeGoogleOAuthReturnTo, startGoogleOAuth } from "@/server/modules/auth/auth-service";
import {
  createOAuthStateCookieValue,
  generateOAuthNonce,
  getOAuthStateCookieOptions,
  OAUTH_STATE_COOKIE_NAME,
} from "@/server/modules/auth/oauth-state";
import { formatPersonName } from "@/shared/lib/user-avatar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseIntent(value: null | string): "login" | "register" {
  return value === "register" ? "register" : "login";
}

export const GET = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "auth-oauth-google", limit: 10, windowMs: 60_000 });

  const url = new URL(req.url);
  const intent = parseIntent(url.searchParams.get("intent"));
  const returnTo = sanitizeGoogleOAuthReturnTo(url.searchParams.get("returnTo") ?? undefined);

  const displayName = formatPersonName(
    url.searchParams.get("firstName") ?? undefined,
    url.searchParams.get("lastName") ?? undefined,
  );

  const pendingActionRaw = url.searchParams.get("pendingAction");
  const pendingAction = pendingActionRaw === "plus_checkout" ? pendingActionRaw : undefined;
  const nonce = generateOAuthNonce();
  const redirectUrl = await startGoogleOAuth(nonce);
  const response = NextResponse.redirect(redirectUrl);

  response.cookies.set({
    name: OAUTH_STATE_COOKIE_NAME,
    value: createOAuthStateCookieValue({
      displayName,
      intent,
      nonce,
      pendingAction,
      returnTo,
    }),
    ...getOAuthStateCookieOptions(),
  });

  return response;
});
