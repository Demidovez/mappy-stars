import { RuleTester } from "eslint";

import rule from "./no-multi-hooks.js";

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
  },
});

ruleTester.run("no-multi-hooks", rule, {
  valid: [
    {
      code: `
        export function useFoo() {
          return 1;
        }
      `,
    },
    {
      code: `
        export const useFoo = () => 1;
        export function helper() {
          return 2;
        }
      `,
    },
    {
      code: `
        export { useFoo } from "./use-foo";
        export { useBar } from "./use-bar";
      `,
    },
    {
      code: `
        export function Component() {
          function useLocal() {
            return 1;
          }
          return useLocal();
        }
      `,
    },
  ],
  invalid: [
    {
      code: `
        export function useFoo() {
          return 1;
        }
        export function useBar() {
          return 2;
        }
      `,
      errors: [{ messageId: "onlyOneHook", data: { name: "useBar" } }],
    },
    {
      code: `
        export const useFoo = () => 1;
        export const useBar = () => 2;
      `,
      errors: [{ messageId: "onlyOneHook", data: { name: "useBar" } }],
    },
  ],
});

console.log("no-multi-hooks: all RuleTester cases passed");
