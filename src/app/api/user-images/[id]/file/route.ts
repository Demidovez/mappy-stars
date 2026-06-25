import { Readable } from "node:stream";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseAppwriteIdParam } from "@/server/http/uuid";
import { getFileStreamForOwner } from "@/server/modules/user-images/user-images-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const id = parseAppwriteIdParam((await ctx.params).id);
  const { stream, mimeType } = await getFileStreamForOwner(user.userId, id);
  const webStream = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;

  return new Response(webStream, {
    headers: {
      "Content-Type": mimeType,
      "Content-Disposition": 'inline; filename="image"',
    },
  });
});
