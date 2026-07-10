import type { ProjectSummary } from "@/entities/project/types";

export function resolveProjectLastSavedAt(project: Pick<ProjectSummary, "lastSavedAt" | "updatedAt">): string {
  return project.lastSavedAt ?? project.updatedAt;
}
