import { NextResponse } from "next/server";

import { clearAuthCookie } from "@/server/http/auth-cookie";
import { withErrorHandling } from "@/server/http/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(() => {
  return Promise.resolve(clearAuthCookie(NextResponse.json({ success: true })));
});
