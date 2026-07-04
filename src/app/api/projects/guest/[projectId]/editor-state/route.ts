import { NextResponse } from "next/server";

import { readGuestTokenHeader } from "@/server/auth/guest-token";
import { BadRequestError, withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { updateEditorStateSchema } from "@/server/modules/editor/schemas";
import { getGuestEditorState, updateGuestEditorState } from "@/server/modules/projects/projects-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

function requireGuestToken(req: Request): string {
  const token = readGuestTokenHeader(req)?.trim();

  if (!token) {
    throw new BadRequestError("Missing X-Guest-Token header");
  }

  return token;
}

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const { projectId } = await ctx.params;
  const token = requireGuestToken(req);

  return NextResponse.json(await getGuestEditorState(projectId, token));
});

export const PUT = withErrorHandling(async (req: Request, ctx: Ctx) => {
  // Bound unauthenticated guest autosaves per IP.
  rateLimit(req, { bucket: "guest-editor-save", limit: 60, windowMs: 60_000 });

  const { projectId } = await ctx.params;
  const token = requireGuestToken(req);
  const dto = await parseJson(req, updateEditorStateSchema);

  return NextResponse.json(await updateGuestEditorState(projectId, token, dto));
});
