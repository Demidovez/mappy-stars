import { afterEach, describe, expect, it, vi } from "vitest";

import { clientIp, rateLimit } from "@/server/http/rate-limit";

const TEST_URL = "http://localhost";

describe("clientIp", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("takes the proxy-appended (last) hop from x-forwarded-for, not the client-supplied first", () => {
    const req = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "192.168.1.1, 10.0.0.1" },
    });

    // 10.0.0.1 is what our nginx observed; 192.168.1.1 is whatever the client sent.
    expect(clientIp(req)).toBe("10.0.0.1");
  });

  it("ignores forged left entries so the key cannot be rotated per request", () => {
    const forged = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "1.1.1.1, 2.2.2.2, 203.0.113.9" },
    });

    const honest = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "9.9.9.9, 203.0.113.9" },
    });

    // Both requests come from the same real client (203.0.113.9) → same key.
    expect(clientIp(forged)).toBe("203.0.113.9");
    expect(clientIp(honest)).toBe("203.0.113.9");
  });

  it("honors TRUSTED_PROXY_COUNT for multi-proxy topologies (e.g. Cloudflare → nginx)", () => {
    vi.stubEnv("TRUSTED_PROXY_COUNT", "2");

    const req = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1, 10.0.0.2" },
    });

    // With 2 trusted proxies the real client sits 2nd-from-last (length - 2).
    expect(clientIp(req)).toBe("10.0.0.1");
  });

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const req = new Request(TEST_URL, {
      headers: { "x-real-ip": "10.0.0.1" },
    });

    expect(clientIp(req)).toBe("10.0.0.1");
  });

  it("returns 'unknown' when no header found", () => {
    const req = new Request(TEST_URL);

    expect(clientIp(req)).toBe("unknown");
  });
});

describe("rateLimit", () => {
  it("allows requests within limit", () => {
    const req = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "1.2.3.4" },
    });

    expect(() => rateLimit(req, { bucket: "test", limit: 5, windowMs: 60000 })).not.toThrow();
  });

  it("throws TooManyRequestsError when limit exceeded", () => {
    const req = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "1.2.3.5" },
    });

    const opts = { bucket: "test-exceed", limit: 1, windowMs: 60000 };

    expect(() => rateLimit(req, opts)).not.toThrow();
    expect(() => rateLimit(req, opts)).toThrow();
    expect(() => rateLimit(req, opts)).toThrow(/Too many requests/);
  });

  it("different buckets are independent", () => {
    const req = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "1.2.3.6" },
    });

    expect(() => rateLimit(req, { bucket: "bucket-a", limit: 1, windowMs: 60000 })).not.toThrow();
    expect(() => rateLimit(req, { bucket: "bucket-a", limit: 1, windowMs: 60000 })).toThrow();

    expect(() => rateLimit(req, { bucket: "bucket-b", limit: 1, windowMs: 60000 })).not.toThrow();
  });
});
