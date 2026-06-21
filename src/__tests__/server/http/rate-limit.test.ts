import { describe, expect, it } from "vitest";

import { clientIp, rateLimit } from "@/server/http/rate-limit";

const TEST_URL = "http://localhost";

describe("clientIp", () => {
  it("extracts IP from x-forwarded-for", () => {
    const req = new Request(TEST_URL, {
      headers: { "x-forwarded-for": "192.168.1.1, 10.0.0.1" },
    });

    expect(clientIp(req)).toBe("192.168.1.1");
  });

  it("falls back to x-real-ip", () => {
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
