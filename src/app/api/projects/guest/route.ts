import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { createGuestProject } from "@/server/modules/projects/projects-service";
import { createProjectSchema } from "@/server/modules/projects/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const dto = await parseJson(req, createProjectSchema);

  return NextResponse.json(await createGuestProject(dto));
});
