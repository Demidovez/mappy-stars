import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { listPublicTemplates } from "@/server/modules/project-templates/project-templates-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async () => {
  return NextResponse.json(await listPublicTemplates());
});
