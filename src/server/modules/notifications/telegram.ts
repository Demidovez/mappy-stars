import { getEnv } from "@/server/config/env";
import { reportDeliveryFailure } from "@/shared/lib/sentry-report";

import type { DeliveryResult } from "./delivery";

const TELEGRAM_API_ORIGIN = "https://api.telegram.org";
// Telegram rejects sendMessage payloads longer than 4096 chars.
const TELEGRAM_MAX_LENGTH = 4096;

export interface TelegramConfig {
  chatId: string;
  token: string;
}

/** Reads bot credentials from env; returns null when delivery is not configured. */
export function getTelegramConfig(): null | TelegramConfig {
  const token = getEnv("TELEGRAM_BOT_TOKEN");
  const chatId = getEnv("TELEGRAM_CONTACT_CHAT_ID");

  if (!token || !chatId) {
    return null;
  }

  return { token, chatId };
}

/** Escape the five characters that break Telegram `parse_mode: "HTML"`. */
export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Send a single HTML message via the Telegram Bot API. */
export async function sendTelegramMessage(text: string): Promise<DeliveryResult> {
  const config = getTelegramConfig();

  if (!config) {
    return { ok: false, error: "config" };
  }

  try {
    const response = await fetch(`${TELEGRAM_API_ORIGIN}/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.chatId,
        text: text.slice(0, TELEGRAM_MAX_LENGTH),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      reportDeliveryFailure({ channel: "telegram", kind: "network" });

      return { ok: false, error: "network" };
    }

    return { ok: true };
  } catch {
    reportDeliveryFailure({ channel: "telegram", kind: "network" });

    return { ok: false, error: "network" };
  }
}
