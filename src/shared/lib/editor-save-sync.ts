import { type EditorProject } from "@/entities/project";

export type PostSaveSyncDecision = { action: "retry" } | { action: "sync"; saved: EditorProject };

/**
 * Pick which project snapshot to PUT. Honors the caller-provided project when it is still the
 * live document; otherwise persists newer local edits (e.g. user edited while save was queued).
 */
export function resolveProjectToPersist(requestedProject: EditorProject, liveProject: EditorProject): EditorProject {
  if (liveProject === requestedProject) {
    return requestedProject;
  }

  return liveProject;
}

/**
 * After a PUT completes, decide whether the server response may replace local editor state.
 * If the user edited during the request, `projectNow` is a newer object — skip sync and retry save.
 */
export function resolvePostSaveSync(
  projectAtSaveStart: EditorProject,
  projectNow: EditorProject,
  saved: EditorProject,
): PostSaveSyncDecision {
  if (projectAtSaveStart !== projectNow) {
    return { action: "retry" };
  }

  return { action: "sync", saved };
}
