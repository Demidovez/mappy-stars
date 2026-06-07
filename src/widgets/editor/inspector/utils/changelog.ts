import type { ChangelogRelease, ChangelogResponse } from "@/shared/api";

export function pickLatestVersion(data: ChangelogResponse | null): string | null {
  const v = data?.releases[0]?.version;

  return typeof v === "string" && v.trim() ? v.trim() : null;
}

export function releaseAt(data: ChangelogResponse | null, index: number): ChangelogRelease | null {
  const list = data?.releases;

  if (!list || index < 0 || index >= list.length) {
    return null;
  }

  return list[index] ?? null;
}
