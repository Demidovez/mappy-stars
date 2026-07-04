import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

import { buildSecurityHeaders } from "./src/shared/lib/security-headers";

/** Umami analytics origin (loads /script.js and receives beacons); default matches the Docker build arg. */
const UMAMI_ORIGIN = (process.env.NEXT_PUBLIC_UMAMI_HOST || "https://analytics.shoomit.com").trim().replace(/\/+$/, "");

const SECURITY_HEADERS = buildSecurityHeaders({
  isProd: process.env.NODE_ENV === "production",
  umamiOrigin: UMAMI_ORIGIN,
});

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  devIndicators: {
    position: "bottom-right",
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // Native / CJS-heavy server packages must not be bundled by Turbopack/webpack.
  serverExternalPackages: ["@resvg/resvg-js", "pdf-lib", "jsdom", "canvas", "@xmldom/xmldom", "node-appwrite"],
  // The star-map renderer reads vendored assets and native binaries at runtime
  // via fs/dynamic require — force them into the standalone output (the tracer
  // can't see them). `canvas` is required by JSDOM for the Celestial engine's
  // canvas 2D context (used even on the SVG path).
  outputFileTracingIncludes: {
    "/api/projects/**": ["./star-map-assets/**", "./node_modules/canvas/**"],
    "/api/exports/**": ["./star-map-assets/**", "./node_modules/canvas/**", "./node_modules/@resvg/**"],
  },
};

// Upload source maps only when a build-time SENTRY_AUTH_TOKEN is present (production /
// Dokploy builds provide it as a build secret). Local and dev builds have no token, so
// upload stays off and the build can't fail on a missing credential. Org/project are read
// from SENTRY_ORG / SENTRY_PROJECT by the SDK. Without upload, production stack traces
// arrive minified and unreadable — the whole point of the error wiring.
const sentrySourcemapUploadEnabled = Boolean(process.env.SENTRY_AUTH_TOKEN?.trim());

export default withSentryConfig(nextConfig, {
  silent: true,
  tunnelRoute: "/monitoring",
  widenClientFileUpload: false,
  sourcemaps: {
    disable: !sentrySourcemapUploadEnabled,
    // Delete the emitted .map files after upload so they're never served publicly.
    deleteSourcemapsAfterUpload: true,
  },
});
