import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withErrorHandling(() => {
  return Promise.resolve(
    NextResponse.json(
      {
        message: "Session refresh is handled by Supabase Auth",
      },
      { status: 410 },
    ),
  );
});
