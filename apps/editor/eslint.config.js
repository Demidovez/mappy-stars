import { defineConfig } from "eslint/config";
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import jsxA11y from "eslint-plugin-jsx-a11y";
import importPlugin from "eslint-plugin-import";
import prettier from "eslint-plugin-prettier";
import eslintConfigPrettier from "eslint-config-prettier";
import fsd from "@conarti/eslint-plugin-feature-sliced";

export default defineConfig(
  {
    ignores: [
      "dist",
      "node_modules",
      ".turbo",
      "vite.config.ts",
      // Avoid TS project-service ambiguity when the workspace has multiple apps (editor + landing).
      "eslint.config.js",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
      files: ["**/*.{ts,tsx}"],
      languageOptions: {
        ecmaVersion: 2020,
        globals: {
          ...globals.browser,
          ...globals.es2020,
        },
        parserOptions: {
          project: ["./tsconfig.json"],
          tsconfigRootDir: import.meta.dirname,
        },
      },
      plugins: {
        "react-hooks": reactHooks,
        "react-refresh": reactRefresh,
        react,
        "jsx-a11y": jsxA11y,
        import: importPlugin,
        prettier,
        "feature-sliced": fsd,
      },
      settings: {
        react: {
          version: "detect",
        },
        "import/resolver": {
          typescript: {
            project: ["./tsconfig.json"],
          },
        },
      },
      rules: {
        ...reactHooks.configs.recommended.rules,
        ...react.configs.recommended.rules,
        ...react.configs["jsx-runtime"].rules,
        ...jsxA11y.configs.recommended.rules,
        "react-refresh/only-export-components": [
          "warn",
          { allowConstantExport: true },
        ],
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
        "@typescript-eslint/no-explicit-any": "warn",

        // FSD Rules
        "feature-sliced/layers-slices": "error",
        "feature-sliced/absolute-relative": "error",
        "feature-sliced/public-api": "error",
      },
    },
  eslintConfigPrettier,
);
