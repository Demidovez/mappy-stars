import { assertEmailVerified } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { createJob } from "@/server/modules/export/export-service";
import { createExportSchema } from "@/server/modules/export/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Ctx = { params: Promise<{ projectId: string }> };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await assertEmailVerified(req);
  const { projectId } = await ctx.params;
  const dto = await parseJson(req, createExportSchema);
  const { artifact } = await createJob(user.userId, projectId, dto.format);

  return new Response(new Uint8Array(artifact.buffer), {
    headers: {
      "Content-Disposition": `attachment; filename="${artifact.fileName}"`,
      "Content-Type": artifact.mimeType,
    },
  });
});
