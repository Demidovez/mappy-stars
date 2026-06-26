#!/usr/bin/env node
/**
 * Appwrite TablesDB utility entrypoint.
 *
 * Usage:
 *   npm run appwrite -- bootstrap
 *   npm run appwrite -- drop-project-description
 */
const COMMANDS = {
  bootstrap: () => import("./appwrite-bootstrap.mjs"),
  "drop-project-description": () => import("./appwrite-drop-project-description.mjs"),
};

const command = process.argv[2];

if (!command || !COMMANDS[command]) {
  console.error("Usage: node scripts/appwrite.mjs <command>");
  console.error("");
  console.error("Available commands:");
  console.error("  bootstrap                  Idempotent TablesDB + Storage bootstrap");
  console.error("  drop-project-description   One-off: remove projects.description column (dev + prod)");
  process.exit(1);
}

const commandModule = await COMMANDS[command]();

if (typeof commandModule.main !== "function") {
  console.error(`[appwrite] command "${command}" does not export main()`);
  process.exit(1);
}

await commandModule.main();
