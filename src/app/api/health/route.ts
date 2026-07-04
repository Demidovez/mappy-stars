import { NextResponse } from "next/server";
import { Query } from "node-appwrite";

import { getServerTablesDb } from "@/server/appwrite/client";
import { getAppwriteDatabaseId } from "@/server/appwrite/config";
import { TableId } from "@/server/db/tables";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const APPWRITE_PING_TIMEOUT_MS = 2000;

/** Lightweight readiness probe against Appwrite (single-row read), bounded by a timeout. */
async function pingAppwrite(): Promise<boolean> {
  const ping = getServerTablesDb()
    .listRows({
      databaseId: getAppwriteDatabaseId(),
      tableId: TableId.projects,
      queries: [Query.limit(1)],
    })
    .then(() => true)
    .catch(() => false);

  const timeout = new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(false), APPWRITE_PING_TIMEOUT_MS);
  });

  return Promise.race([ping, timeout]);
}

export async function GET() {
  const appwriteOk = await pingAppwrite();

  return NextResponse.json(
    {
      status: appwriteOk ? "ok" : "degraded",
      appwrite: appwriteOk ? "ok" : "unreachable",
      timestamp: new Date().toISOString(),
    },
    { status: appwriteOk ? 200 : 503 },
  );
}
