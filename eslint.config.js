import { createRequire } from "node:module";

import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import perfectionist from "eslint-plugin-perfectionist";
import prettier from "eslint-plugin-prettier";
import sonarjs from "eslint-plugin-sonarjs";
import unusedImports from "eslint-plugin-unused-imports";

import noMultiHooks from "./eslint-local/rules/no-multi-hooks.js";

const require = createRequire(import.meta.url);
const nextCoreWebVitals = require("eslint-config-next/core-web-vitals");

export default defineConfig(
  {
    ignores: [
      "eslint.config.js",
      "eslint-local/**",
      "next.config.ts",
      "postcss.config.js",
      "next-env.d.ts",
      ".next/**",
      "coverage/**",
      "star-map-assets/**",
      "scripts/**",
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
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: "./tsconfig.json",
        },
      },
    },
    plugins: {
      prettier,
      sonarjs,
      perfectionist,
      "unused-imports": unusedImports,
      local: {
        rules: {
          "no-multi-hooks": noMultiHooks,
        },
      },
    },
    rules: {
      "prettier/prettier": "error",

      // Order interface / type-literal members: required props first, then
      // optional, then methods. Callback props written as `onX: () => void`
      // are `property` (not `method`), so they sort within the property groups.
      "perfectionist/sort-interfaces": [
        "error",
        {
          type: "natural",
          order: "asc",
          groups: [
            "index-signature",
            "required-property",
            "optional-property",
            "required-method",
            "optional-method",
            "unknown",
          ],
        },
      ],
      "perfectionist/sort-object-types": [
        "error",
        {
          type: "natural",
          order: "asc",
          groups: [
            "index-signature",
            "required-property",
            "optional-property",
            "required-method",
            "optional-method",
            "unknown",
          ],
        },
      ],
      "perfectionist/sort-named-imports": ["error", { type: "natural", order: "asc", ignoreCase: true }],
      "perfectionist/sort-jsx-props": ["error", { type: "natural", order: "asc", ignoreCase: true }],
      "perfectionist/sort-union-types": ["error", { type: "natural", order: "asc" }],

      "sonarjs/expression-complexity": ["error", { max: 3 }],
      "sonarjs/cognitive-complexity": ["warn", 15],
      "sonarjs/no-identical-functions": "error",
      "sonarjs/no-collapsible-if": "error",
      "sonarjs/no-redundant-jump": "error",
      "sonarjs/no-small-switch": "error",
      "sonarjs/no-nested-template-literals": "error",
      "sonarjs/no-duplicate-string": ["warn", { threshold: 5 }],
      "sonarjs/prefer-immediate-return": "error",

      eqeqeq: ["error", "always"],
      "prefer-const": "error",
      "object-shorthand": "error",
      "no-throw-literal": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression > FunctionExpression.callee[id=null]",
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

      // Imports
      "import/no-duplicates": "error",
      "import/no-cycle": ["error", { maxDepth: Infinity }],
      "import/no-self-import": "error",
      "import/no-useless-path-segments": "error",
      "import/newline-after-import": "error",
      "import/first": "error",
      "import/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index", "object", "type"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],

      // Unused imports / vars (unused-imports owns this; TS rule off to avoid dupes)
      "@typescript-eslint/no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],

      // TypeScript correctness (type-aware — the project parser is already
      // configured above, so these come essentially for free).
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/array-type": ["error", { default: "array-simple" }],
      "@typescript-eslint/no-floating-promises": "error",
      // Async handlers on JSX attributes (onClick/onSubmit) are fine in React;
      // keep the other misuse checks (promises in conditionals, spreads, etc.).
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/require-await": "error",
      "@typescript-eslint/no-unnecessary-condition": "warn",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true, allowBoolean: true }],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      // `||` / `!x` defaulting on strings & numbers (blank-after-trim, 0) is an
      // intentional idiom here; enforce `??` for nullable objects/booleans where
      // `||` would be a genuine footgun.
      "@typescript-eslint/prefer-nullish-coalescing": ["error", { ignorePrimitives: { string: true, number: true } }],
      "@typescript-eslint/prefer-optional-chain": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-misused-new": "error",
      "@typescript-eslint/no-base-to-string": "error",
      "@typescript-eslint/no-redundant-type-constituents": "error",
      "@typescript-eslint/no-duplicate-type-constituents": "error",
      "@typescript-eslint/ban-ts-comment": "error",

      // Naming conventions — lenient: warn-only, skips destructured (backend
      // shapes are often snake_case) and object-literal property names.
      "@typescript-eslint/naming-convention": [
        "warn",
        { selector: "typeLike", format: ["PascalCase"] },
        {
          selector: "variable",
          format: ["camelCase", "PascalCase", "UPPER_CASE"],
          leadingUnderscore: "allow",
        },
        {
          selector: "variable",
          modifiers: ["destructured"],
          format: null,
        },
        {
          selector: "function",
          format: ["camelCase", "PascalCase"],
        },
        {
          selector: "import",
          format: ["camelCase", "PascalCase"],
        },
      ],

      "no-console": ["warn", { allow: ["warn", "error"] }],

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
      "react/self-closing-comp": "error",
      "react/jsx-boolean-value": ["error", "never"],
      "react/jsx-fragments": ["error", "syntax"],
      "react/jsx-pascal-case": "error",
      "react/no-array-index-key": "warn",
      "react/jsx-curly-brace-presence": ["error", { props: "never", children: "never" }],
      // False positives on TSX when ESLint runs outside the package cwd (monorepo IDE).
      "react/no-unescaped-entities": "off",
      "react/function-component-definition": [
        "error",
        {
          namedComponents: "arrow-function",
          unnamedComponents: "arrow-function",
        },
      ],
      // One React component / custom hook per file (matches project convention).
      "react/no-multi-comp": "error",
      "local/no-multi-hooks": "error",

      // Accessibility — these go beyond the subset enabled by Next core-web-vitals.
      "jsx-a11y/click-events-have-key-events": "warn",
      "jsx-a11y/no-static-element-interactions": "warn",
      "jsx-a11y/no-noninteractive-element-interactions": "warn",
      "jsx-a11y/label-has-associated-control": "warn",
      "jsx-a11y/anchor-is-valid": "warn",
      "jsx-a11y/mouse-events-have-key-events": "warn",
    },
  },
  // Vitest globals (vi, describe, expect) — separate TS project.
  {
    files: ["**/*.test.{ts,tsx}", "src/__tests__/setup.ts", "vitest.config.ts"],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.vitest.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: ["./tsconfig.vitest.json"],
        },
      },
    },
  },
  // Next.js App Router route entrypoints use `export default function` by
  // convention; the arrow-only component style does not apply to them.
  {
    files: [
      "src/app/page.tsx",
      "src/app/layout.tsx",
      "src/app/**/page.tsx",
      "src/app/**/layout.tsx",
      "src/app/**/template.tsx",
      "src/app/**/error.tsx",
      "src/app/**/loading.tsx",
      "src/app/**/not-found.tsx",
      "src/app/**/global-error.tsx",
    ],
    rules: {
      "react/function-component-definition": "off",
    },
  },
  // shadcn CLI emits generated primitives; relax style/strictness rules on them
  // — these files are regenerated. Compound primitives intentionally keep
  // multiple related components in one file (Dialog + DialogContent, etc.).
  {
    files: ["src/shared/ui/shadcn/**/*.{ts,tsx}"],
    rules: {
      "perfectionist/sort-jsx-props": "off",
      "react/function-component-definition": "off",
      "react/jsx-no-bind": "off",
      "react/no-multi-comp": "off",
      "sonarjs/cognitive-complexity": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
    },
  },
  // Server tier (ported backend) and API route handlers wrap untyped native
  // libs; relax the type-unsafe rules that would only produce noise here.
  {
    files: ["src/server/**/*.ts", "src/app/api/**/*.ts"],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
      // The ported backend wraps untyped native libs (canvas, jsdom, xmldom,
      // resvg, pdf-lib) whose values surface as `any`. Type-unsafe rules here
      // would only produce noise, so relax them for the server tier.
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-base-to-string": "off",
    },
  },
  eslintConfigPrettier,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Require curly braces for all control statements, even single-line ones
      // (e.g. `if (!el) return;` must be `if (!el) { return; }`). Declared here,
      // after eslintConfigPrettier, which would otherwise turn this rule off.
      curly: ["error", "all"],

      "padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: "return" },
        { blankLine: "always", prev: ["const", "let", "var"], next: "*" },
        { blankLine: "always", prev: "*", next: ["const", "let", "var"] },
        { blankLine: "always", prev: "block-like", next: "*" },
        { blankLine: "always", prev: "*", next: "block-like" },
        {
          blankLine: "never",
          prev: "singleline-const",
          next: "singleline-const",
        },
        { blankLine: "never", prev: "singleline-let", next: "singleline-let" },
        { blankLine: "never", prev: "singleline-var", next: "singleline-var" },
      ],
    },
  },
);
