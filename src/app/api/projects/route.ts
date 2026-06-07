import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import {
  createForUser,
  listForUser,
} from "@/server/modules/projects/projects-service";
import { createProjectSchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);

  return NextResponse.json(await listForUser(user.userId));
});

export const POST = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const dto = await parseJson(req, createProjectSchema);

  return NextResponse.json(await createForUser(user.userId, dto));
});
