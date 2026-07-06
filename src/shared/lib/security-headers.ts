/**
 * Security response headers (CSP + hardening) applied to every route via
 * next.config `headers()`. Kept as a standalone, dependency-free module so the policy
 * can be unit-tested without booting Next.
 *
 * `'unsafe-inline'` for script/style is required by Next's inline bootstrap/hydration
 * scripts and injected styles (a nonce policy would need per-request proxy); this
 * CSP is defense-in-depth, not a substitute for output encoding. The locked directives
 * (object-src/base-uri/frame-ancestors) and the allow-listed connect/img/frame sources
 * are the meaningful protections (clickjacking + exfiltration).
 */

/** Freemius overlay checkout injects an iframe/script from this origin. */
const FREEMIUS_ORIGIN = "https://*.freemius.com";
/** Google OAuth profile photos (UserAvatar after sign-in). */
const GOOGLE_AVATAR_ORIGIN = "https://*.googleusercontent.com";
/** Google Fonts CSS (editor font picker + canvas text). */
const GOOGLE_FONTS_CSS_ORIGIN = "https://fonts.googleapis.com";
/** Google Fonts webfont files referenced by the CSS above. */
const GOOGLE_FONTS_FILES_ORIGIN = "https://fonts.gstatic.com";

export interface SecurityHeader {
  key: string;
  value: string;
}

export function buildContentSecurityPolicy(options: { isProd: boolean; umamiOrigin: string }): string {
  const { isProd, umamiOrigin } = options;
  const scriptSrc = ["'self'", "'unsafe-inline'", umamiOrigin, FREEMIUS_ORIGIN];
  const connectSrc = ["'self'", umamiOrigin];

  if (!isProd) {
    // Next's dev HMR needs eval and a websocket back to the dev server.
    scriptSrc.push("'unsafe-eval'");
    connectSrc.push("ws://localhost:*", "http://localhost:*");
  }

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "form-action": ["'self'"],
    "script-src": scriptSrc,
    "style-src": ["'self'", "'unsafe-inline'", GOOGLE_FONTS_CSS_ORIGIN],
    "img-src": ["'self'", "data:", "blob:", GOOGLE_AVATAR_ORIGIN],
    "font-src": ["'self'", "data:", GOOGLE_FONTS_FILES_ORIGIN],
    "connect-src": connectSrc,
    "frame-src": [FREEMIUS_ORIGIN],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "media-src": ["'self'"],
  };

  const policy = Object.entries(directives)
    .map(([directive, sources]) => `${directive} ${sources.join(" ")}`)
    .join("; ");

  // Force HTTPS upgrades in production only (localhost dev is http).
  return isProd ? `${policy}; upgrade-insecure-requests` : policy;
}

export function buildSecurityHeaders(options: { isProd: boolean; umamiOrigin: string }): SecurityHeader[] {
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
    ...(options.isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
  ];
}
