import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseJson } from "@/server/http/validate";
import { submitContact } from "@/server/modules/contact/contact-service";
import { submitContactSchema } from "@/server/modules/contact/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "contact", limit: 5, windowMs: 60_000 });

  const dto = await parseJson(req, submitContactSchema);

  await submitContact(dto);

  // Consistent success envelope with the other action endpoints (M10).
  return NextResponse.json({ success: true as const });
});
