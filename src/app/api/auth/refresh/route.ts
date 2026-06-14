import { NextResponse } from "next/server";

import {
  clearAuthCookies,
  getAppwriteSessionSecretFromRequest,
  getAuthTokenFromRequest,
  setAppwriteSessionCookie,
  setAuthCookie,
} from "@/server/http/auth-cookie";
import { UnauthorizedError, withErrorHandling } from "@/server/http/errors";
import { refreshSession } from "@/server/modules/auth/auth-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorizedRefreshResponse(): NextResponse {
  return clearAuthCookies(
    NextResponse.json(
      {
        statusCode: 401,
        message: "Unauthorized",
        error: "Unauthorized",
      },
      { status: 401 },
    ),
  );
}

export const POST = withErrorHandling(async (req: Request) => {
  const accessToken = getAuthTokenFromRequest(req);
  const sessionSecret = getAppwriteSessionSecretFromRequest(req);

  if (!accessToken && !sessionSecret) {
    throw new UnauthorizedError();
  }

  let pack;

  try {
    pack = await refreshSession({ accessToken, sessionSecret });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return unauthorizedRefreshResponse();
    }

    throw error;
  }

  const response = NextResponse.json({
    accessToken: pack.accessToken,
    user: pack.user,
  });

  setAuthCookie(response, pack.accessToken);

  if (pack.sessionSecret && pack.sessionExpiresAt) {
    setAppwriteSessionCookie(response, pack.sessionSecret, pack.sessionExpiresAt);
  }

  return response;
});
