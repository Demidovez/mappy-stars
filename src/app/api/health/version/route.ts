import { NextResponse } from "next/server";

import { APP_VERSION } from "@/server/common/app-version";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ version: APP_VERSION });
}
