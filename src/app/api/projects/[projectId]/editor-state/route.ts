import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { updateEditorStateSchema } from "@/server/modules/editor/schemas";
import {
  getEditorState,
  updateEditorState,
} from "@/server/modules/projects/projects-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;

  return NextResponse.json(await getEditorState(projectId, user.userId));
});

export const PUT = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const dto = await parseJson(req, updateEditorStateSchema);

  return NextResponse.json(
    await updateEditorState(projectId, user.userId, dto),
  );
});
