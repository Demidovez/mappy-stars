import { createHash } from "node:crypto";

type ProjectEditorRevisionSource = {
  config: unknown;
  lastSavedAt: Date | null;
  name: string;
  updatedAt: Date;
};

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
 * Older Appwrite tables can lack `lastSavedAt`. Their revision must also be independent from
 * `$updatedAt`, so use a stable fingerprint of the editor state instead. This preserves conflict detection
 * for simultaneous tabs while ensuring a thumbnail write cannot invalidate an autosave.
 */
export function projectEditorRevision(project: ProjectEditorRevisionSource): string {
  if (project.lastSavedAt) {
    return project.lastSavedAt.toISOString();
  }

  const editorState = JSON.stringify({ config: project.config, name: project.name });

  return `state:${createHash("sha256").update(editorState).digest("hex")}`;
}
