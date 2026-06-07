import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { getCurrentPlan } from "@/server/modules/billing/billing-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);

  return NextResponse.json(await getCurrentPlan(user.userId));
});
