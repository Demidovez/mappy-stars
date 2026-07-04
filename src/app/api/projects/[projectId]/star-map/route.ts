import { getAuthUser } from "@/server/http/auth";
import { UnauthorizedError, withErrorHandling } from "@/server/http/errors";
import { getGuestStarMapSvg, getStarMapSvgWithOverrides } from "@/server/modules/projects/projects-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

const SVG_HEADERS = { "Content-Type": "image/svg+xml" };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const svg = await getStarMapSvgWithOverrides(projectId, user.userId, body);

  return new Response(svg, { headers: SVG_HEADERS });
});

// GET is the guest `<img>` fallback. It embeds date/time/lat/lon-derived imagery, so it
// must be authorized: the guest token arrives as a query param (an <img> can't send the
// X-Guest-Token header) and is verified before rendering.
export const GET = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const { projectId } = await ctx.params;
  const token = new URL(req.url).searchParams.get("token")?.trim();

  if (!token) {
    throw new UnauthorizedError();
  }

  const svg = await getGuestStarMapSvg(projectId, token);

  return new Response(svg, { headers: SVG_HEADERS });
});
