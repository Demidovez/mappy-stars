import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { updateProfileName } from "@/server/modules/auth/auth-service";
import { profileNameSchema } from "@/server/modules/auth/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PATCH = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const dto = await parseJson(req, profileNameSchema);
  const profile = await updateProfileName(user.userId, dto);

  return NextResponse.json({ user: profile });
});
