import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import {
  getStarMapSvg,
  getStarMapSvgWithOverrides,
} from "@/server/modules/projects/projects-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ projectId: string }> };

const SVG_HEADERS = { "Content-Type": "image/svg+xml" };

export const POST = withErrorHandling(async (req: Request, ctx: Ctx) => {
  const user = await getAuthUser(req);
  const { projectId } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const svg = await getStarMapSvgWithOverrides(
    projectId,
    user.userId,
    body ?? {},
  );

  return new Response(svg, { headers: SVG_HEADERS });
});

export const GET = withErrorHandling(async (_req: Request, ctx: Ctx) => {
  const { projectId } = await ctx.params;
  const svg = await getStarMapSvg(projectId);

  return new Response(svg, { headers: SVG_HEADERS });
});
