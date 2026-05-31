/**
 * Notification stubs. The notify-bot Telegram integration was removed during
 * the monolith migration; these are log-only and intentionally never throw so
 * the contact endpoint keeps returning { ok: true }.
 * TODO: подключить реальную доставку (email/Telegram) позже.
 */

export function sendWelcomeEmail(
  email: string,
  displayName?: string | null,
): Promise<void> {
  console.warn(
    `[notifications] welcome email scheduled for ${email} (${displayName ?? "anonymous user"})`,
  );
  return Promise.resolve();
}

export function sendExportReadyEmail(
  email: string,
  fileName: string,
): Promise<void> {
  console.warn(
    `[notifications] export ready email scheduled for ${email}: ${fileName}`,
  );
  return Promise.resolve();
}

export function sendContactForm(payload: {
  contact: string;
  message: string;
  locale?: "en" | "ru";
}): Promise<void> {
  console.warn("[notifications] contact form (stub, no delivery):", payload);
  return Promise.resolve();
}
