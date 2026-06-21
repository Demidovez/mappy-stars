import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { sendOtp } from "@/server/modules/auth/auth-service";
import { otpSendSchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "auth-otp-send", limit: 5, windowMs: 60_000 });

  const dto = await parseJson(req, otpSendSchema);
  const result = await sendOtp(dto);

  return NextResponse.json(result);
});
