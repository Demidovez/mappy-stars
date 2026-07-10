import type { ProjectRow } from "./types";

/**
 * Optimistic-concurrency token for editor-state saves — the last **content** save time, not Appwrite's
 * system `$updatedAt` (exposed as `project.updatedAt`).
 *
 * `$updatedAt` is bumped by *any* write to the project row, including the fire-and-forget background
 * thumbnail refresh (`projectsRepo.updateThumb`). Keying concurrency off it makes a thumb write that lands
 * between two single-tab autosaves invalidate the client's freshly-adopted base → a spurious 409
 * "Project changed elsewhere". `lastSavedAt` is written only by real editor/metadata saves and is left
 * untouched by the thumb write, so it is a stable base across background thumb refreshes.
 *
 * Falls back to `updatedAt` for rows that predate the `lastSavedAt` column (behaviour unchanged there).
 */
export function projectEditorRevision(project: ProjectRow): string {
  return (project.lastSavedAt ?? project.updatedAt).toISOString();
}
