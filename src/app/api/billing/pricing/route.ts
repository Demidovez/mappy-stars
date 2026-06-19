import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { getPublicPricing } from "@/server/modules/billing/billing-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async () => {
  return NextResponse.json(await getPublicPricing());
});
