import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { createJob } from "@/server/modules/export/export-service";
import { createExportSchema } from "@/server/modules/export/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const dto = await parseJson(req, createExportSchema);
  // Credits are debited synchronously here; the render runs in the background.
  // The client polls GET /exports/jobs/:id and downloads once the job completes.
  const { job, reused } = await createJob(user.userId, projectId, dto.format);

  return NextResponse.json({ ...job, reused }, { status: 202 });
});
