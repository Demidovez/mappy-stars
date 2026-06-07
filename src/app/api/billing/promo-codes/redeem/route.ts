import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { redeemPromoCode } from "@/server/modules/billing/billing-service";
import { redeemPromoCodeSchema } from "@/server/modules/billing/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const dto = await parseJson(req, redeemPromoCodeSchema);

  return NextResponse.json(await redeemPromoCode(user.userId, dto.code));
});
