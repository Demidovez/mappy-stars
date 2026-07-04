import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { createGuestProject } from "@/server/modules/projects/projects-service";
import { createProjectSchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  // Unauthenticated: cap creation per IP so a script can't mass-insert guest rows.
  rateLimit(req, { bucket: "guest-project-create", limit: 10, windowMs: 60_000 });

  const dto = await parseJson(req, createProjectSchema);

  return NextResponse.json(await createGuestProject(dto));
});
