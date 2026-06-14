import { getClientSentryDsn, getServerSentryDsn, isSentryEnabled, scrubSentryEvent, sentryEnvironment } from "./sentry";

import type { BrowserOptions, NodeOptions } from "@sentry/nextjs";

export function getSentryClientOptions(): BrowserOptions {
  const dsn = getClientSentryDsn();

  return {
    dsn,
    enabled: isSentryEnabled() && Boolean(dsn),
    environment: sentryEnvironment,
    tracesSampleRate: 0,
    beforeSend: scrubSentryEvent,
  };
}

export function getSentryServerOptions(): NodeOptions {
  const dsn = getServerSentryDsn();

  return {
    dsn,
    enabled: isSentryEnabled() && Boolean(dsn),
    environment: sentryEnvironment,
    tracesSampleRate: 0,
    beforeSend: scrubSentryEvent,
  };
}
