import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { createProjectFromTemplate } from "@/server/modules/project-templates/project-templates-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ templateId: string }> };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const templateId = parseAppwriteIdParam((await ctx.params).templateId);

  return NextResponse.json(await createProjectFromTemplate(user.userId, templateId));
});
