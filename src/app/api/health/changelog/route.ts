import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChangelogFileShape {
  releases: Array<{
    fixes: Record<string, string[]>;
    improvements: Record<string, string[]>;
    version: string;
  }>;
}

export async function GET() {
  const filePath = join(process.cwd(), "changelog.json");

  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    const isRecord = typeof parsed === "object" && parsed !== null;
    const hasReleasesField = isRecord && "releases" in parsed;
    const releases = hasReleasesField ? (parsed as ChangelogFileShape).releases : null;
    const hasValidReleases = Array.isArray(releases);

    if (!isRecord || !hasReleasesField || !hasValidReleases) {
      console.warn("changelog.json: invalid shape, expected { releases: [] }");

      return NextResponse.json({ releases: [] });
    }

    return NextResponse.json(parsed as ChangelogFileShape);
  } catch (err) {
    console.warn(`changelog.json: ${err instanceof Error ? err.message : String(err)}`);

    return NextResponse.json({ releases: [] });
  }
}
