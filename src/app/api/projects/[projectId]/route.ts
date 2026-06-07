import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import {
  getProjectSummary,
  removeProject,
  updateProjectMetadata,
} from "@/server/modules/projects/projects-service";
import { updateProjectSchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;

  return NextResponse.json(await getProjectSummary(projectId, user.userId));
});

export const PATCH = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const dto = await parseJson(req, updateProjectSchema);

  return NextResponse.json(
    await updateProjectMetadata(projectId, user.userId, dto),
  );
});

export const DELETE = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;

  await removeProject(projectId, user.userId);

  return NextResponse.json({ success: true });
});
