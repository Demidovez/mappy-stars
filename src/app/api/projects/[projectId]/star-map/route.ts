import { getAuthUser } from "@/server/http/auth";
import { UnauthorizedError, withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { getGuestStarMapSvg, getStarMapSvgWithOverrides } from "@/server/modules/projects/projects-service";
import { starMapRenderOverridesSchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

const SVG_HEADERS = { "Content-Type": "image/svg+xml" };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);

  // Each render spins up jsdom + the Celestial engine; cap per-user request rate so a
  // single account can't flood the renderer (concurrency is separately bounded in the
  // service). Keyed per-user (bucket carries the userId) rather than per-IP.
  rateLimit(req, { bucket: `star-map:${user.userId}`, limit: 60, windowMs: 60_000 });

  const { projectId } = await ctx.params;
  const overrides = await parseJson(req, starMapRenderOverridesSchema);
  const svg = await getStarMapSvgWithOverrides(projectId, user.userId, overrides);

  return new Response(svg, { headers: SVG_HEADERS });
});

// GET is the guest `<img>` fallback. It embeds date/time/lat/lon-derived imagery, so it
// must be authorized: the guest token arrives as a query param (an <img> can't send the
// X-Guest-Token header) and is verified before rendering.
export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  // Rate-limit by IP before the render (guest requests carry no user identity).
  rateLimit(req, { bucket: "star-map-guest", limit: 30, windowMs: 60_000 });

  const { projectId } = await ctx.params;
  const token = new URL(req.url).searchParams.get("token")?.trim();

  if (!token) {
    throw new UnauthorizedError();
  }

  const svg = await getGuestStarMapSvg(projectId, token);

  return new Response(svg, { headers: SVG_HEADERS });
});
