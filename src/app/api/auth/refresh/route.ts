import { NextResponse } from "next/server";

import {
  readRefreshTokenFromRequest,
  setRefreshTokenCookie,
} from "@/server/auth/cookies";
import { UnauthorizedError, withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { refresh } from "@/server/modules/auth/auth-service";
import { refreshSchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const dto = await parseJson(req, refreshSchema);
  const token = readRefreshTokenFromRequest(req, dto.refreshToken);

  if (!token) {
    throw new UnauthorizedError("Missing refresh token");
  }

  const pack = await refresh(token);

  const res = NextResponse.json({
    accessToken: pack.accessToken,
    user: pack.user,
  });

  setRefreshTokenCookie(res, pack.refreshToken);

  return res;
});
