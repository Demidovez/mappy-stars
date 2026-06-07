import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChangelogFileShape {
  releases: Array<{
    version: string;
    fixes: Record<string, string[]>;
    improvements: Record<string, string[]>;
  }>;
}

export async function GET() {
  const filePath = join(process.cwd(), "changelog.json");

  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("releases" in parsed) ||
      !Array.isArray((parsed as ChangelogFileShape).releases)
    ) {
      console.warn("changelog.json: invalid shape, expected { releases: [] }");

      return NextResponse.json({ releases: [] });
    }

    return NextResponse.json(parsed as ChangelogFileShape);
  } catch (err) {
    console.warn(`changelog.json: ${String((err as Error)?.message ?? err)}`);

    return NextResponse.json({ releases: [] });
  }
}
