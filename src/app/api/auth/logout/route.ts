import { NextResponse } from "next/server";

import { clearAuthCookies, getAppwriteSessionSecretFromRequest } from "@/server/http/auth-cookie";
import { withErrorHandling } from "@/server/http/errors";
import { logout } from "@/server/modules/auth/auth-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const sessionSecret = getAppwriteSessionSecretFromRequest(req);

  await logout(sessionSecret);

  return clearAuthCookies(NextResponse.json({ success: true }));
});
