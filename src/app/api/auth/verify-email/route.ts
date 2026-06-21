import { NextResponse } from "next/server";

import { setAuthCookies } from "@/server/http/auth-cookie";
import { BadRequestError, withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { confirmEmailVerification } from "@/server/modules/auth/auth-service";
import { verifyEmailSchema } from "@/server/modules/auth/schemas";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "auth-verify-email", limit: 10, windowMs: 60_000 });

  const dto = await parseJson(req, verifyEmailSchema);

  if (!dto.userId) {
    throw new BadRequestError(API_ERROR.VALIDATION_FAILED);
  }

  const result = await confirmEmailVerification({
    userId: dto.userId,
    secret: dto.secret,
  });

  return setAuthCookies(
    NextResponse.json({
      accessToken: result.accessToken,
      emailVerified: result.emailVerified,
      user: result.user,
    }),
    {
      accessToken: result.accessToken,
      sessionSecret: result.sessionSecret,
      sessionExpiresAt: result.sessionExpiresAt,
    },
  );
});
