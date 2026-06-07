import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { claimGuestProject } from "@/server/modules/projects/projects-service";
import { claimGuestProjectSchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const dto = await parseJson(req, claimGuestProjectSchema);

  return NextResponse.json(
    await claimGuestProject(projectId, dto.guestToken, user.userId),
  );
});
