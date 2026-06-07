import { createRequire } from "node:module";

import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import fsd from "@conarti/eslint-plugin-feature-sliced";
import prettier from "eslint-plugin-prettier";
import sonarjs from "eslint-plugin-sonarjs";

const require = createRequire(import.meta.url);
const nextCoreWebVitals = require("eslint-config-next/core-web-vitals");

export default defineConfig(
  {
    ignores: [
      "eslint.config.js",
      "drizzle.config.ts",
      "star-map-assets/**",
      "drizzle/**",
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
      sonarjs,
    },
    rules: {
      "prettier/prettier": "error",
      "sonarjs/expression-complexity": ["error", { max: 3 }],

      eqeqeq: ["error", "always", { null: "ignore" }],
      "prefer-const": "error",
      "object-shorthand": "error",
      "no-throw-literal": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression > FunctionExpression.callee[id=null]",
          message:
            "Immediately invoked function expressions (IIFE) are not allowed. Extract the logic into a named function.",
        },
        {
          selector: "CallExpression > ArrowFunctionExpression.callee",
          message:
            "Immediately invoked function expressions (IIFE) are not allowed. Extract the logic into a named function.",
        },
      ],
      "no-duplicate-imports": "off",
      "import/no-duplicates": "error",

      "react/jsx-no-bind": [
        "error",
        {
          ignoreDOMComponents: false,
          ignoreRefs: false,
          allowArrowFunctions: false,
          allowFunctions: false,
          allowBind: false,
        },
      ],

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
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/array-type": ["error", { default: "array-simple" }],
      "@typescript-eslint/no-non-null-assertion": "warn",

      "feature-sliced/layers-slices": "error",
      "feature-sliced/absolute-relative": "error",
      "feature-sliced/public-api": "error",
    },
  },
  // shadcn CLI emits `@/shared/lib/utils`; allow aliases inside generated primitives.
  {
    files: ["src/shared/ui/shadcn/**/*.{ts,tsx}"],
    rules: {
      "feature-sliced/absolute-relative": "off",
    },
  },
  // Server tier (ported backend) and API route handlers are not part of the
  // Feature-Sliced frontend architecture; they use plain module structure.
  {
    files: ["src/server/**/*.ts", "src/app/api/**/*.ts"],
    rules: {
      "feature-sliced/layers-slices": "off",
      "feature-sliced/absolute-relative": "off",
      "feature-sliced/public-api": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  eslintConfigPrettier,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: "return" },
        { blankLine: "always", prev: ["const", "let", "var"], next: "*" },
        { blankLine: "always", prev: "*", next: ["const", "let", "var"] },
        { blankLine: "always", prev: "block-like", next: "*" },
        { blankLine: "always", prev: "*", next: "block-like" },
        { blankLine: "never", prev: "singleline-const", next: "singleline-const" },
        { blankLine: "never", prev: "singleline-let", next: "singleline-let" },
        { blankLine: "never", prev: "singleline-var", next: "singleline-var" },
      ],
    },
  },
);
