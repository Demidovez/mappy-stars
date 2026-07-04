import path from "path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next"],
    css: false,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "html"],
      // Only gate the money-critical modules that are fully unit-tested — the app is
      // large and mostly UI, so enforcing coverage globally would be noise. Other money
      // paths (billing-service, export-service) have their own tests but mix in
      // untested-by-design branches (checkout/pricing), so they are not gated here.
      // `npm run test:coverage` runs this.
      include: ["src/server/modules/credits/credits-service.ts", "src/server/modules/billing/freemius-fulfillment.ts"],
      thresholds: {
        // Guardrail for the credit-ledger and fulfillment paths as they change.
        lines: 90,
        functions: 90,
        branches: 85,
        statements: 90,
      },
    },
  },
});
