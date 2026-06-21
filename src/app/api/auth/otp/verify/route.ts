import { NextResponse } from "next/server";

import { setAuthCookies } from "@/server/http/auth-cookie";
import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { verifyOtp } from "@/server/modules/auth/auth-service";
import { otpVerifySchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "auth-otp-verify", limit: 10, windowMs: 60_000 });

  const dto = await parseJson(req, otpVerifySchema);
  const pack = await verifyOtp(dto);

  return setAuthCookies(
    NextResponse.json({
      accessToken: pack.accessToken,
      authOutcome: pack.authOutcome,
      user: pack.user,
    }),
    {
      accessToken: pack.accessToken,
      sessionExpiresAt: pack.sessionExpiresAt,
      sessionSecret: pack.sessionSecret,
    },
  );
});
