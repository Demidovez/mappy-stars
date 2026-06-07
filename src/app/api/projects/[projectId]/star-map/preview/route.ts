import { createHash } from "node:crypto";

import { getAuthUser } from "@/server/http/auth";
import { BadRequestError, withErrorHandling } from "@/server/http/errors";
import { parseQuery } from "@/server/http/validate";
import {
  getStarMapSkeletonSvgWithOverrides,
  getStarMapSvgWithOverrides,
} from "@/server/modules/projects/projects-service";
import { starMapPreviewQuerySchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

function decodeStarMapPreviewConfigParam(
  encoded: string,
): Record<string, unknown> {
  let json: string;

  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4;
    const padded = pad ? base64 + "=".repeat(4 - pad) : base64;

    json = Buffer.from(padded, "base64").toString("utf8");
  } catch {
    throw new BadRequestError("Invalid star-map preview config encoding");
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch {
    throw new BadRequestError("Invalid star-map preview config JSON");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BadRequestError("Star-map preview config must be a JSON object");
  }

  return parsed as Record<string, unknown>;
}

function starMapPreviewEtag(
  projectId: string,
  configQueryParam: string,
): string {
  const hash = createHash("sha256")
    .update(projectId, "utf8")
    .update("\0")
    .update(configQueryParam, "utf8")
    .digest("hex");

  return `"${hash}"`;
}

function ifNoneMatchSatisfies(header: string | null, etag: string): boolean {
  if (!header?.trim()) {
    return false;
  }

  for (const raw of header.split(",")) {
    const part = raw.trim();
    const candidate = part.startsWith("W/") ? part.slice(2).trim() : part;

    if (candidate === etag) {
      return true;
    }
  }

  return false;
}

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const query = parseQuery(req, starMapPreviewQuerySchema);
  const overrides = decodeStarMapPreviewConfigParam(query.config);

  if (query.clientBake) {
    const svg = await getStarMapSkeletonSvgWithOverrides(
      projectId,
      user.userId,
      overrides,
    );

    return new Response(svg, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
        Vary: "Authorization",
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Length": String(Buffer.byteLength(svg, "utf8")),
      },
    });
  }

  const etag = starMapPreviewEtag(projectId, query.config);

  const sharedHeaders: Record<string, string> = {
    "Cache-Control": "private, max-age=3600",
    Vary: "Authorization",
    ETag: etag,
  };

  if (ifNoneMatchSatisfies(req.headers.get("if-none-match"), etag)) {
    return new Response(null, { status: 304, headers: sharedHeaders });
  }

  const svg = await getStarMapSvgWithOverrides(
    projectId,
    user.userId,
    overrides,
  );

  return new Response(svg, {
    status: 200,
    headers: {
      ...sharedHeaders,
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Length": String(Buffer.byteLength(svg, "utf8")),
    },
  });
});
