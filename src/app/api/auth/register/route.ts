import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { register } from "@/server/modules/auth/auth-service";
import { registerSchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const dto = await parseJson(req, registerSchema);
  const pack = await register(dto);

  return NextResponse.json({
    accessToken: pack.accessToken,
    user: pack.user,
  });
});
