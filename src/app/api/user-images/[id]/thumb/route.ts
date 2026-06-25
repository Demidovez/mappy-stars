import { Readable } from "node:stream";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { getThumbStreamForOwner } from "@/server/modules/user-images/user-images-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GALLERY_THUMB_CACHE_CONTROL = "private, max-age=86400, stale-while-revalidate=604800";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const id = parseAppwriteIdParam((await ctx.params).id);
  const { stream, mimeType, etag } = await getThumbStreamForOwner(user.userId, id);

  if (req.headers.get("if-none-match") === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        "Cache-Control": GALLERY_THUMB_CACHE_CONTROL,
        ETag: etag,
      },
    });
  }

  const webStream = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;

  return new Response(webStream, {
    headers: {
      "Cache-Control": GALLERY_THUMB_CACHE_CONTROL,
      "Content-Disposition": 'inline; filename="thumb.webp"',
      "Content-Type": mimeType,
      ETag: etag,
    },
  });
});
