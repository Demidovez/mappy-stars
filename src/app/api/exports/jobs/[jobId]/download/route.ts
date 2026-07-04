import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { getJobArtifact } from "@/server/modules/export/export-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ jobId: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const jobId = parseAppwriteIdParam((await ctx.params).jobId);
  const artifact = await getJobArtifact(jobId, user.userId);

  return new Response(new Uint8Array(artifact.buffer), {
    headers: {
      "Content-Disposition": `attachment; filename="${artifact.fileName}"`,
      "Content-Type": artifact.mimeType,
    },
  });
});
