import { createRequire } from "node:module";

import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import fsd from "@conarti/eslint-plugin-feature-sliced";
import prettier from "eslint-plugin-prettier";

const require = createRequire(import.meta.url);
const nextCoreWebVitals = require("eslint-config-next/core-web-vitals");

export default defineConfig(
  {
    ignores: [
      // Avoid TS project-service ambiguity when the workspace has multiple apps (editor + landing).
      "eslint.config.js",
    ],
  },
  ...nextCoreWebVitals,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      prettier,
      "feature-sliced": fsd,
    },
    rules: {
      "prettier/prettier": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "import/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            "parent",
            "sibling",
            "index",
            "object",
            "type",
          ],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",

      "feature-sliced/layers-slices": "error",
      "feature-sliced/absolute-relative": "error",
      "feature-sliced/public-api": "error",
    },
  },
  eslintConfigPrettier,
);
