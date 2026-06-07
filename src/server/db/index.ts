import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { requireEnv } from "@/server/config/env";

import * as schema from "./schema";

/**
 * Single postgres.js pool, created lazily on first use and cached on globalThis
 * so Next.js dev hot-reloads don't open a new pool each time. Lazy init also
 * keeps `next build` from requiring DATABASE_URL (no query runs at build time).
 */
type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __pgClient?: ReturnType<typeof postgres>;
  __drizzle?: DrizzleDb;
};

function getDb(): DrizzleDb {
  if (globalForDb.__drizzle) {
    return globalForDb.__drizzle;
  }

  const client =
    globalForDb.__pgClient ??
    postgres(requireEnv("DATABASE_URL"), { max: 10, prepare: false });

  const instance = drizzle(client, { schema });

  globalForDb.__pgClient = client;
  globalForDb.__drizzle = instance;

  return instance;
}

export type DB = DrizzleDb;

// Proxy forwards every access to the lazily-created drizzle instance, binding
// methods to it so `this` stays correct.
export const db = new Proxy({} as DrizzleDb, {
  get(_target, prop) {
    const real = getDb() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];

    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
