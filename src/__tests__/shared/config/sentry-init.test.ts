import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { getSentryClientOptions, getSentryServerOptions } from "@/shared/config/sentry-init";

const SERVER_KEY = "SENTRY_TRACES_SAMPLE_RATE";
const CLIENT_KEY = "NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE";

describe("sentry trace sample rate", () => {
  let originalServer: string | undefined;
  let originalClient: string | undefined;

  beforeEach(() => {
    originalServer = process.env[SERVER_KEY];
    originalClient = process.env[CLIENT_KEY];
  });

  afterEach(() => {
    if (originalServer === undefined) {
      delete process.env[SERVER_KEY];
    } else {
      process.env[SERVER_KEY] = originalServer;
    }

    if (originalClient === undefined) {
      delete process.env[CLIENT_KEY];
    } else {
      process.env[CLIENT_KEY] = originalClient;
    }
  });

  it("defaults to 0 (errors only) when unset", () => {
    delete process.env[SERVER_KEY];
    delete process.env[CLIENT_KEY];

    expect(getSentryServerOptions().tracesSampleRate).toBe(0);
    expect(getSentryClientOptions().tracesSampleRate).toBe(0);
  });

  it("honors a valid 0..1 rate from the env", () => {
    process.env[SERVER_KEY] = "0.1";
    process.env[CLIENT_KEY] = "0.25";

    expect(getSentryServerOptions().tracesSampleRate).toBe(0.1);
    expect(getSentryClientOptions().tracesSampleRate).toBe(0.25);
  });

  it("falls back to 0 for out-of-range or unparseable values", () => {
    for (const bad of ["-0.5", "2", "abc", ""]) {
      process.env[SERVER_KEY] = bad;
      expect(getSentryServerOptions().tracesSampleRate).toBe(0);
    }
  });
});
