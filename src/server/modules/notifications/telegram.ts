import { getEnv } from "@/server/config/env";

const TELEGRAM_API_ORIGIN = "https://api.telegram.org";

export interface TelegramConfig {
  token: string;
  chatId: string;
}

/** Reads bot credentials from env; returns null when delivery is not configured. */
export function getTelegramConfig(): TelegramConfig | null {
  const token = getEnv("TELEGRAM_BOT_TOKEN");
  const chatId = getEnv("TELEGRAM_CONTACT_CHAT_ID");

  if (!token || !chatId) return null;

  return { token, chatId };
}

/** Escape the five characters that break Telegram `parse_mode: "HTML"`. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Send a single message via the Telegram Bot API. Throws on any non-OK
 * response so callers can decide whether to surface the failure.
 */
export async function sendTelegramMessage(
  config: TelegramConfig,
  text: string,
): Promise<void> {
  const response = await fetch(
    `${TELEGRAM_API_ORIGIN}/bot${config.token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");

    throw new Error(
      `Telegram sendMessage failed (${response.status}): ${detail}`,
    );
  }
}
