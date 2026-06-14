import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  devIndicators: {
    position: "bottom-right",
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

export default withSentryConfig(nextConfig, {
  silent: true,
  tunnelRoute: "/monitoring",
  widenClientFileUpload: false,
  sourcemaps: {
    disable: true,
  },
});
