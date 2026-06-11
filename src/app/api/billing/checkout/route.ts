import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { withErrorHandling } from "@/server/http/errors";
import { parseJson } from "@/server/http/validate";
import { checkout } from "@/server/modules/billing/billing-service";
import { checkoutSchema } from "@/server/modules/billing/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const dto = await parseJson(req, checkoutSchema);

  return NextResponse.json(await checkout(user.userId, dto));
});
