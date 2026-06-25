import { getEnv } from "@/server/config/env";
import { ServiceUnavailableError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { combineDelivery } from "./delivery";
import { sendContactEmail } from "./resend";
import { escapeHtml, sendTelegramMessage } from "./telegram";

/**
 * Notification layer. The contact form is delivered to Telegram and/or email
 * (Resend) when configured; either channel succeeding is enough. With no
 * channels configured, contact submissions are log-only so local dev keeps working.
 */

export async function sendWelcomeEmail(email: string, displayName?: null | string): Promise<void> {
  console.warn(`[notifications] welcome email scheduled for ${email} (${displayName ?? "anonymous user"})`);

  return Promise.resolve();
}

export async function sendExportReadyEmail(email: string, fileName: string): Promise<void> {
  console.warn(`[notifications] export ready email scheduled for ${email}: ${fileName}`);

  return Promise.resolve();
}

export async function sendContactForm(payload: {
  contact: string;
  message: string;
  locale?: "en" | "ru";
}): Promise<void> {
  const source = getEnv("TELEGRAM_SOURCE_NAME") ?? "Unknown project";

  const telegramText = [
    `📬 <b>New contact message</b>`,
    `<b>Source:</b> ${escapeHtml(source)}`,
    `<b>Locale:</b> ${escapeHtml(payload.locale ?? "—")}`,
    `<b>Contact:</b> ${escapeHtml(payload.contact)}`,
    "",
    escapeHtml(payload.message),
  ].join("\n");

  const plainText = [
    `📬 New contact message`,
    `Source: ${source}`,
    `Locale: ${payload.locale ?? "—"}`,
    `Contact: ${payload.contact}`,
    "",
    payload.message,
  ].join("\n");

  const [telegram, mail] = await Promise.all([
    sendTelegramMessage(telegramText),
    sendContactEmail(`New contact message from ${source}`, plainText),
  ]);

  const result = combineDelivery(telegram, mail);

  if (result.ok) {
    return;
  }

  if (result.error === "config") {
    console.warn("[notifications] contact form (no delivery channels configured, not delivered):", payload);

    return;
  }

  console.error("[notifications] contact form delivery failed on all configured channels");
  throw new ServiceUnavailableError(API_ERROR.CONTACT_DELIVERY_FAILED);
}
