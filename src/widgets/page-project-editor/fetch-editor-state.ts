import { type EditorProject } from "@/entities/project";
import { claimGuestProject, getEditorState, getGuestEditorState } from "@/shared/api";
import { clearGuestProjectToken, readGuestProjectToken } from "@/shared/lib/guest-project-token";

/** Loads the editor state for an authenticated user (claiming any guest draft) or a guest viewer. */
export async function fetchProjectEditorState(
  hasSession: boolean,
  projectId: string,
  guestAccessToken: null | string,
  signal?: AbortSignal,
): Promise<EditorProject> {
  if (hasSession) {
    const storedGuest = readGuestProjectToken(projectId);

    if (storedGuest) {
      try {
        await claimGuestProject(projectId, storedGuest);
      } catch {
        // Claiming is best-effort; the token is cleared either way below.
      }

      clearGuestProjectToken(projectId);
    }

    return getEditorState(projectId, signal);
  }

  if (!guestAccessToken) {
    throw new Error("Missing guest access");
  }

  return getGuestEditorState(projectId, guestAccessToken, signal);
}
