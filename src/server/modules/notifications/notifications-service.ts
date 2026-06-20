import { getEnv } from "@/server/config/env";
import { ServiceUnavailableError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";
import { reportDeliveryFailure } from "@/shared/lib/sentry-report";

import { escapeHtml, getTelegramConfig, sendTelegramMessage } from "./telegram";

/**
 * Notification layer. Email channels are still log-only stubs that never throw.
 * The contact form is delivered to a personal Telegram chat when
 * TELEGRAM_BOT_TOKEN + TELEGRAM_CONTACT_CHAT_ID are set; otherwise it falls back
 * to the log-only behaviour so local dev keeps working.
 * TODO: подключить реальную доставку email позже.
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
  const config = getTelegramConfig();

  if (!config) {
    console.warn("[notifications] contact form (no Telegram config, not delivered):", payload);

    return;
  }

  const source = getEnv("TELEGRAM_SOURCE_NAME") ?? "Unknown project";

  const text = [
    `📬 <b>New contact message</b>`,
    `<b>Source:</b> ${escapeHtml(source)}`,
    `<b>Locale:</b> ${escapeHtml(payload.locale ?? "—")}`,
    `<b>Contact:</b> ${escapeHtml(payload.contact)}`,
    "",
    escapeHtml(payload.message),
  ].join("\n");

  try {
    await sendTelegramMessage(config, text);
  } catch (err) {
    // Surface the failure so the sender can retry instead of silently losing
    // the message; keep the Telegram details server-side only.
    console.error("[notifications] contact form Telegram delivery failed:", err);
    reportDeliveryFailure({ channel: "telegram", kind: "network" });
    throw new ServiceUnavailableError(API_ERROR.CONTACT_DELIVERY_FAILED);
  }
}
