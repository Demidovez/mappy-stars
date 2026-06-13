import { NextResponse } from "next/server";

import { getAuthTokenFromRequest, setAuthCookie } from "@/server/http/auth-cookie";
import { UnauthorizedError, withErrorHandling } from "@/server/http/errors";
import { refreshSession } from "@/server/modules/auth/auth-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const token = getAuthTokenFromRequest(req);

  if (!token) {
    throw new UnauthorizedError();
  }

  const pack = await refreshSession(token);

  return setAuthCookie(
    NextResponse.json({
      accessToken: pack.accessToken,
      user: pack.user,
    }),
    pack.accessToken,
  );
});
