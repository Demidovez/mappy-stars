import { describe, expect, it } from "vitest";

import { buildContentSecurityPolicy, buildSecurityHeaders } from "@/shared/lib/security-headers";

const UMAMI = "https://analytics.shoomit.com";

function parseCsp(policy: string): Record<string, string[]> {
  const entries = policy
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part): [string, string[]] => {
      const [directive, ...sources] = part.split(/\s+/);

      return [directive ?? "", sources];
    });

  return Object.fromEntries(entries);
}

describe("buildContentSecurityPolicy", () => {
  it("locks the anti-clickjacking / anti-plugin directives", () => {
    const csp = parseCsp(buildContentSecurityPolicy({ isProd: true, umamiOrigin: UMAMI }));

    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    expect(csp["base-uri"]).toEqual(["'self'"]);
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["form-action"]).toEqual(["'self'"]);
  });

  it("allow-lists Umami (script + connect) and Freemius (script + frame)", () => {
    const csp = parseCsp(buildContentSecurityPolicy({ isProd: true, umamiOrigin: UMAMI }));

    expect(csp["script-src"]).toContain(UMAMI);
    expect(csp["script-src"]).toContain("https://*.freemius.com");
    expect(csp["connect-src"]).toContain(UMAMI);
    expect(csp["frame-src"]).toContain("https://*.freemius.com");
    // Blob/data images (gallery previews, Freemius loading gif) and Google OAuth avatars.
    expect(csp["img-src"]).toEqual(
      expect.arrayContaining(["'self'", "data:", "blob:", "https://*.googleusercontent.com"]),
    );
  });

  it("allow-lists Google Fonts (stylesheet + webfont files) for the editor font picker", () => {
    const csp = parseCsp(buildContentSecurityPolicy({ isProd: true, umamiOrigin: UMAMI }));

    expect(csp["style-src"]).toContain("https://fonts.googleapis.com");
    expect(csp["font-src"]).toContain("https://fonts.gstatic.com");
  });

  it("does not allow eval, websockets, or http in production, and upgrades insecure requests", () => {
    const policy = buildContentSecurityPolicy({ isProd: true, umamiOrigin: UMAMI });
    const csp = parseCsp(policy);

    expect(csp["script-src"]).not.toContain("'unsafe-eval'");
    expect(csp["connect-src"]).not.toContain("ws://localhost:*");
    expect(policy).toContain("upgrade-insecure-requests");
  });

  it("relaxes for dev HMR (eval + websocket) and drops the https upgrade", () => {
    const policy = buildContentSecurityPolicy({ isProd: false, umamiOrigin: UMAMI });
    const csp = parseCsp(policy);

    expect(csp["script-src"]).toContain("'unsafe-eval'");
    expect(csp["connect-src"]).toContain("ws://localhost:*");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });
});

describe("buildSecurityHeaders", () => {
  it("includes the core hardening headers", () => {
    const headers = buildSecurityHeaders({ isProd: true, umamiOrigin: UMAMI });
    const byKey = Object.fromEntries(headers.map((h) => [h.key, h.value]));

    expect(byKey["X-Content-Type-Options"]).toBe("nosniff");
    expect(byKey["X-Frame-Options"]).toBe("DENY");
    expect(byKey["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(byKey["Permissions-Policy"]).toContain("geolocation=()");
    expect(byKey["Content-Security-Policy"]).toBeTruthy();
  });

  it("sends HSTS only in production", () => {
    const prod = buildSecurityHeaders({ isProd: true, umamiOrigin: UMAMI });
    const dev = buildSecurityHeaders({ isProd: false, umamiOrigin: UMAMI });

    expect(prod.some((h) => h.key === "Strict-Transport-Security")).toBe(true);
    expect(dev.some((h) => h.key === "Strict-Transport-Security")).toBe(false);
  });
});
