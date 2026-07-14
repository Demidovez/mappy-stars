import { Readable } from "node:stream";

import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { getPublicTemplate } from "@/server/modules/project-templates/project-templates-service";
import { getTemplatePreviewStream } from "@/server/modules/project-templates/template-thumb-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TEMPLATE_PREVIEW_CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

type Ctx = { params: Promise<{ templateId: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const templateId = parseAppwriteIdParam((await ctx.params).templateId);
  const template = await getPublicTemplate(templateId);
  const { stream, mimeType, etag } = await getTemplatePreviewStream(template);

  if (req.headers.get("if-none-match") === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        "Cache-Control": TEMPLATE_PREVIEW_CACHE_CONTROL,
        ETag: etag,
      },
    });
  }

  const webStream = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;

  return new Response(webStream, {
    headers: {
      "Cache-Control": TEMPLATE_PREVIEW_CACHE_CONTROL,
      "Content-Disposition": 'inline; filename="template-preview.webp"',
      "Content-Type": mimeType,
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    },
  });
});
