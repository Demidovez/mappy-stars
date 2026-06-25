import { afterEach, describe, expect, it, vi } from "vitest";

import { sendContactEmail } from "@/server/modules/notifications/resend";

describe("sendContactEmail", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns config when RESEND_API_KEY is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("RESEND_FROM", "test@example.com");

    const result = await sendContactEmail("Subject", "Body");

    expect(result).toEqual({ ok: false, error: "config" });
  });

  it("returns config when RESEND_FROM is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_123");
    vi.stubEnv("RESEND_FROM", "");

    const result = await sendContactEmail("Subject", "Body");

    expect(result).toEqual({ ok: false, error: "config" });
  });

  it("returns ok on successful delivery", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_123");
    vi.stubEnv("RESEND_FROM", "noreply@example.com");
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true });

    const result = await sendContactEmail("Subject", "Body");

    expect(result).toEqual({ ok: true });
  });

  it("returns network on failed response", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_123");
    vi.stubEnv("RESEND_FROM", "noreply@example.com");
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });

    const result = await sendContactEmail("Subject", "Body");

    expect(result).toEqual({ ok: false, error: "network" });
  });

  it("returns network on fetch error", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_123");
    vi.stubEnv("RESEND_FROM", "noreply@example.com");
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

    const result = await sendContactEmail("Subject", "Body");

    expect(result).toEqual({ ok: false, error: "network" });
  });
});
