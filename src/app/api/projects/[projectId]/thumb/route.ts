import { Readable } from "node:stream";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { getThumbStreamForOwner } from "@/server/modules/projects/project-thumb-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROJECT_THUMB_CACHE_CONTROL = "private, max-age=86400, stale-while-revalidate=604800";

type Ctx = { params: Promise<{ projectId: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const projectId = parseAppwriteIdParam((await ctx.params).projectId);
  const { stream, mimeType, etag } = await getThumbStreamForOwner(user.userId, projectId);

  if (req.headers.get("if-none-match") === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        "Cache-Control": PROJECT_THUMB_CACHE_CONTROL,
        ETag: etag,
      },
    });
  }

  const webStream = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;

  return new Response(webStream, {
    headers: {
      "Cache-Control": PROJECT_THUMB_CACHE_CONTROL,
      "Content-Disposition": 'inline; filename="project-thumb.webp"',
      "Content-Type": mimeType,
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    },
  });
});
