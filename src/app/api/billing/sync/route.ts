import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { fulfillFreemiusLicense } from "@/server/modules/billing/freemius-fulfillment";
import { syncPurchaseSchema } from "@/server/modules/billing/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Client-side fulfillment fallback when Freemius webhooks are delayed or unreachable (e.g. local dev). */
export const POST = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const dto = await parseJson(req, syncPurchaseSchema);

  return NextResponse.json(await fulfillFreemiusLicense(dto.licenseId, { userId: user.userId }));
});
