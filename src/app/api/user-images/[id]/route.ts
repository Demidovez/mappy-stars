import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { parseJson } from "@/server/http/validate";
import { updateUserImageSchema } from "@/server/modules/user-images/schemas";
import { remove, serializeUserImage, updateDisplayName } from "@/server/modules/user-images/user-images-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const id = parseAppwriteIdParam((await ctx.params).id);
  const dto = await parseJson(req, updateUserImageSchema);
  const row = await updateDisplayName(user.userId, id, dto.displayName);

  return NextResponse.json(serializeUserImage(row));
});

export const DELETE = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const id = parseAppwriteIdParam((await ctx.params).id);

  await remove(user.userId, id);

  return NextResponse.json({ success: true as const });
});
