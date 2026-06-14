import type { ErrorEvent, EventHint } from "@sentry/nextjs";

const PII_KEYS = new Set([
  "appwrite_api_key",
  "authorization",
  "contact",
  "contact_extra",
  "cookie",
  "displayname",
  "email",
  "message",
  "name",
  "password",
  "secret",
  "session",
  "telegram_bot_token",
  "token",
]);

const scrubValue = (value: unknown): unknown => {
  if (typeof value !== "object" || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(scrubValue);
  }

  const record = value as Record<string, unknown>;
  const scrubbed: Record<string, unknown> = {};

  for (const [key, entry] of Object.entries(record)) {
    scrubbed[key] = PII_KEYS.has(key.toLowerCase()) ? "[Redacted]" : scrubValue(entry);
  }

  return scrubbed;
};

export const scrubSentryEvent = (event: ErrorEvent, _hint: EventHint): ErrorEvent => {
  if (event.extra) {
    event.extra = scrubValue(event.extra) as Record<string, unknown>;
  }

  if (event.contexts) {
    event.contexts = scrubValue(event.contexts) as typeof event.contexts;
  }

  return event;
};

export function getServerSentryDsn(): string | undefined {
  return process.env.SENTRY_DSN?.trim() || undefined;
}

export function getClientSentryDsn(): string | undefined {
  return process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || undefined;
}

export function isSentryEnabled(): boolean {
  return process.env.NODE_ENV === "production";
}

export const sentryEnvironment = "production";
