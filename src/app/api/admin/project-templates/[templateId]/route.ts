import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { parseJson } from "@/server/http/validate";
import { deleteTemplate, updateTemplate } from "@/server/modules/project-templates/project-templates-service";
import { updateProjectTemplateSchema } from "@/server/modules/project-templates/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ templateId: string }> };

export const PATCH = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const templateId = parseAppwriteIdParam((await ctx.params).templateId);
  const dto = await parseJson(req, updateProjectTemplateSchema);

  return NextResponse.json(await updateTemplate(user.userId, templateId, dto));
});

export const DELETE = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const templateId = parseAppwriteIdParam((await ctx.params).templateId);

  await deleteTemplate(user.userId, templateId);

  return NextResponse.json({ success: true });
});
