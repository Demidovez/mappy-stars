import { NextResponse } from "next/server";

import { getPaymentProviderName, isFreemiusConfigured } from "@/server/config/freemius";
import { withErrorHandling } from "@/server/http/errors";
import { getFreemius } from "@/server/lib/freemius";
import { createFreemiusWebhookListener } from "@/server/modules/billing/freemius-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(async (req: Request) => {
  if (getPaymentProviderName() !== "freemius") {
    return NextResponse.json({ ok: true, skipped: "payment_provider_not_freemius" });
  }

  if (!isFreemiusConfigured()) {
    console.error("[freemius-webhook] PAYMENT_PROVIDER=freemius but Freemius env is incomplete");

    // 5xx (not 200) so Freemius retries instead of dropping the event — a misconfig here
    // must not silently lose paid purchases while ops fixes the env (M9).
    return NextResponse.json({ ok: false, error: "freemius_not_configured" }, { status: 503 });
  }

  try {
    const freemius = getFreemius();
    const listener = createFreemiusWebhookListener();

    return await freemius.webhook.processFetch(listener, req);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[freemius-webhook] processing failed", { message });

    // 5xx so Freemius retries delivery instead of dropping the event.
    return NextResponse.json({ ok: false, error: "webhook_failed" }, { status: 500 });
  }
});
