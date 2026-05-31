import { defineConfig } from "drizzle-kit";

/**
 * The schema is hand-authored to match the existing TypeORM-created tables.
 * Use `drizzle-kit studio` / `introspect` for inspection only. Do NOT run
 * `push`/`generate` against the production DB — it would risk existing data.
 * Future schema changes go through generated migrations in ./drizzle.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  verbose: true,
  strict: true,
});
