import { NextResponse } from "next/server";

import { setAuthCookies } from "@/server/http/auth-cookie";
import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { register } from "@/server/modules/auth/auth-service";
import { registerSchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "auth-register", limit: 5, windowMs: 60_000 });

  const dto = await parseJson(req, registerSchema);
  const pack = await register(dto);

  return setAuthCookies(
    NextResponse.json({
      accessToken: pack.accessToken,
      user: pack.user,
    }),
    {
      accessToken: pack.accessToken,
      sessionSecret: pack.sessionSecret,
      sessionExpiresAt: pack.sessionExpiresAt,
    },
  );
});
