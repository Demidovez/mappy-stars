import { createHash } from "node:crypto";

import { readGuestTokenHeader } from "@/server/auth/guest-token";
import { type AuthenticatedUser, getAuthUser } from "@/server/http/auth";
import { getAuthTokenFromRequest } from "@/server/http/auth-cookie";
import { BadRequestError, UnauthorizedError, withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseQuery } from "@/server/http/validate";
import {
  getGuestStarMapSkeletonSvgWithOverrides,
  getGuestStarMapSvgWithOverrides,
  getStarMapSkeletonSvgWithOverrides,
  getStarMapSvgWithOverrides,
} from "@/server/modules/projects/projects-service";
import { starMapPreviewQuerySchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };
type JsonObject = Record<string, unknown>;

function decodeStarMapPreviewConfigParam(encoded: string): JsonObject {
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

  return parsed as JsonObject;
}

function starMapPreviewEtag(projectId: string, config: string): string {
  const hash = createHash("sha256").update(projectId, "utf8").update("\0").update(config, "utf8").digest("hex");

  return `"${hash}"`;
}

function ifNoneMatchSatisfies(header: null | string, etag: string): boolean {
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

type StarMapPreviewAuth = { guestToken: string; mode: "guest" } | { mode: "user"; user: AuthenticatedUser };

async function resolveStarMapPreviewAuth(req: Request): Promise<StarMapPreviewAuth> {
  const authToken = getAuthTokenFromRequest(req);

  if (authToken) {
    const user = await getAuthUser(req);

    return { mode: "user", user };
  }

  const guestToken = readGuestTokenHeader(req)?.trim() || null;

  if (guestToken) {
    return { mode: "guest", guestToken };
  }

  throw new UnauthorizedError();
}

export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const { projectId } = await ctx.params;
  const query = parseQuery(req, starMapPreviewQuerySchema);
  const overrides = decodeStarMapPreviewConfigParam(query.config);
  const auth = await resolveStarMapPreviewAuth(req);

  // Each render spins up jsdom + the Celestial engine. Limit the per-user render rate
  // (concurrency is separately bounded in the service); cache hits below return 304
  // before this, so they don't consume the budget. Generous enough for interactive
  // editing, which debounces preview requests.
  const enforceRenderRateLimit = (): void => {
    if (auth.mode === "user") {
      rateLimit(req, { bucket: `star-map-preview:${auth.user.userId}`, limit: 120, windowMs: 60_000 });

      return;
    }

    rateLimit(req, { bucket: "star-map-preview-guest", limit: 60, windowMs: 60_000 });
  };

  if (query.clientBake) {
    enforceRenderRateLimit();

    const svg =
      auth.mode === "user"
        ? await getStarMapSkeletonSvgWithOverrides(projectId, auth.user.userId, overrides)
        : await getGuestStarMapSkeletonSvgWithOverrides(projectId, auth.guestToken, overrides);

    return new Response(svg, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
        Vary: auth.mode === "user" ? "Authorization" : "X-Guest-Token",
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Length": String(Buffer.byteLength(svg, "utf8")),
      },
    });
  }

  const etag = starMapPreviewEtag(projectId, query.config);

  const sharedHeaders: Record<string, string> = {
    "Cache-Control": "private, max-age=3600",
    Vary: auth.mode === "user" ? "Authorization" : "X-Guest-Token",
    ETag: etag,
  };

  if (ifNoneMatchSatisfies(req.headers.get("if-none-match"), etag)) {
    return new Response(null, { status: 304, headers: sharedHeaders });
  }

  enforceRenderRateLimit();

  const svg =
    auth.mode === "user"
      ? await getStarMapSvgWithOverrides(projectId, auth.user.userId, overrides)
      : await getGuestStarMapSvgWithOverrides(projectId, auth.guestToken, overrides);

  return new Response(svg, {
    status: 200,
    headers: {
      ...sharedHeaders,
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Length": String(Buffer.byteLength(svg, "utf8")),
    },
  });
});
