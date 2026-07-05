import { getEnv } from "@/server/config/env";
import { reportDeliveryFailure } from "@/shared/lib/sentry-report";

import type { DeliveryResult } from "./delivery";

const RESEND_API = "https://api.resend.com/emails";

function contactEmailRecipient(): string {
  return getEnv("CONTACT_EMAIL_TO")?.trim() || "info@mappystars.com";
}

/** Email delivery via Resend's HTTP API — redundant channel alongside Telegram. */
export async function sendContactEmail(subject: string, text: string): Promise<DeliveryResult> {
  const apiKey = getEnv("RESEND_API_KEY");
  const from = getEnv("RESEND_FROM");

  if (!apiKey || !from) {
    return { ok: false, error: "config" };
  }

  try {
    const response = await fetch(RESEND_API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, subject, text, to: contactEmailRecipient() }),
      cache: "no-store",
    });

    if (!response.ok) {
      reportDeliveryFailure({ channel: "resend", kind: "network" });

      return { ok: false, error: "network" };
    }

    return { ok: true };
  } catch {
    reportDeliveryFailure({ channel: "resend", kind: "network" });

    return { ok: false, error: "network" };
  }
}
