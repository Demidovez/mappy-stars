import { NextResponse } from "next/server";

import { clearRefreshTokenCookie } from "@/server/auth/cookies";
import { withErrorHandling } from "@/server/http/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(() => {
  const res = NextResponse.json({ success: true });

  clearRefreshTokenCookie(res);

  return Promise.resolve(res);
});
