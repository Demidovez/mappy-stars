#!/usr/bin/env node
/**
 * One-off migration: drop projects.description from mappy_stars_dev and mappy_stars_prod.
 * Safe to re-run (skips when the column is already absent).
 *
 * Usage:
 *   npm run appwrite -- drop-project-description
 *
 * Run after deploying code that no longer uses project description.
 */
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import { createTablesDbClient, DATABASE_IDS, ignoreNotFound, loadEnvFile } from "./appwrite-shared.mjs";

const TABLE_ID = "projects";
const COLUMN_KEY = "description";

export async function main() {
  loadEnvFile();

  const tablesDb = createTablesDbClient();

  for (const databaseId of DATABASE_IDS) {
    const deleted = await ignoreNotFound(() =>
      tablesDb.deleteColumn({
        databaseId,
        tableId: TABLE_ID,
        key: COLUMN_KEY,
      }),
    );

    if (deleted) {
      console.log(`[drop-project-description] deleted ${databaseId}/${TABLE_ID}.${COLUMN_KEY}`);
    } else {
      console.log(`[drop-project-description] skip (already absent) ${databaseId}/${TABLE_ID}.${COLUMN_KEY}`);
    }
  }

  console.log("[drop-project-description] done");
}

const isDirectRun = fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isDirectRun) {
  await main();
}
