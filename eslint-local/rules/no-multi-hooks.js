/**
 * Disallow declaring more than one custom React hook per file.
 *
 * A custom hook is a top-level function/const whose name matches /^use[A-Z]/.
 * Re-exports (`export { useFoo } from "..."`) are ignored.
 */

const HOOK_NAME = /^use[A-Z]/;

/**
 * @param {string | null | undefined} name
 * @returns {boolean}
 */
function isHookName(name) {
  return typeof name === "string" && HOOK_NAME.test(name);
}

/**
 * @param {import('eslint').Rule.Node} node
 * @returns {boolean}
 */
function isTopLevel(node) {
  let current = node.parent;

  while (current) {
    if (current.type === "Program") {
      return true;
    }

    if (current.type === "ExportNamedDeclaration" || current.type === "ExportDefaultDeclaration") {
      current = current.parent;
      continue;
    }

    return false;
  }

  return false;
}

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow multiple custom React hook definitions per file",
    },
    schema: [],
    messages: {
      onlyOneHook: "Declare only one custom React hook per file (found {{name}}).",
    },
  },

  create(context) {
    /** @type {import('eslint').Rule.Node[]} */
    const hookNodes = [];

    return {
      FunctionDeclaration(node) {
        if (!isTopLevel(node) || !isHookName(node.id?.name)) {
          return;
        }

        hookNodes.push(node);
      },

      VariableDeclarator(node) {
        if (node.parent.type !== "VariableDeclaration" || !isTopLevel(node.parent)) {
          return;
        }

        if (node.id.type !== "Identifier" || !isHookName(node.id.name)) {
          return;
        }

        if (node.init?.type !== "ArrowFunctionExpression" && node.init?.type !== "FunctionExpression") {
          return;
        }

        hookNodes.push(node);
      },

      "Program:exit"() {
        if (hookNodes.length <= 1) {
          return;
        }

        for (const node of hookNodes.slice(1)) {
          const name =
            node.type === "FunctionDeclaration"
              ? node.id?.name
              : node.type === "VariableDeclarator" && node.id.type === "Identifier"
                ? node.id.name
                : "hook";

          context.report({
            node,
            messageId: "onlyOneHook",
            data: { name: name ?? "hook" },
          });
        }
      },
    };
  },
};

export default rule;
