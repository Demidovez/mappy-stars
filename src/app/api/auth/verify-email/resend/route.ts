import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { resendVerificationEmail } from "@/server/modules/auth/auth-service";
import { resendVerificationSchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "auth-verify-email-resend", limit: 3, windowMs: 60_000 });

  const dto = await parseJson(req, resendVerificationSchema);

  await resendVerificationEmail(dto);

  return NextResponse.json({ ok: true });
});
