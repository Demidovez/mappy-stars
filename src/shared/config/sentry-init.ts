import { getClientSentryDsn, getServerSentryDsn, isSentryEnabled, scrubSentryEvent, sentryEnvironment } from "./sentry";

import type { BrowserOptions, NodeOptions } from "@sentry/nextjs";

/**
 * Parses a 0..1 trace sample rate from an env value, defaulting to 0 (errors only).
 * Kept env-driven so tracing can be dialled up operationally without a code change —
 * anything out of range or unparseable falls back to off.
 */
function resolveTracesSampleRate(raw: string | undefined): number {
  const parsed = Number(raw);

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    return 0;
  }

  return parsed;
}

export function getSentryClientOptions(): BrowserOptions {
  const dsn = getClientSentryDsn();

  return {
    dsn,
    enabled: isSentryEnabled() && Boolean(dsn),
    environment: sentryEnvironment,
    // Client rate is baked at build time (NEXT_PUBLIC_*).
    tracesSampleRate: resolveTracesSampleRate(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE),
    beforeSend: scrubSentryEvent,
  };
}

export function getSentryServerOptions(): NodeOptions {
  const dsn = getServerSentryDsn();

  return {
    dsn,
    enabled: isSentryEnabled() && Boolean(dsn),
    environment: sentryEnvironment,
    // Server rate is read from the runtime env.
    tracesSampleRate: resolveTracesSampleRate(process.env.SENTRY_TRACES_SAMPLE_RATE),
    beforeSend: scrubSentryEvent,
  };
}
