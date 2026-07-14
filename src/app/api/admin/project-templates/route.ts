import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { createTemplate, listAdminTemplates } from "@/server/modules/project-templates/project-templates-service";
import { createProjectTemplateSchema } from "@/server/modules/project-templates/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);

  return NextResponse.json(await listAdminTemplates(user.userId));
});

export const POST = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const dto = await parseJson(req, createProjectTemplateSchema);

  return NextResponse.json(await createTemplate(user.userId, dto));
});
