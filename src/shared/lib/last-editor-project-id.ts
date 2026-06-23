export const LAST_EDITOR_PROJECT_ID_KEY = "mappy:lastProjectId";

export function readLastEditorProjectId(): null | string {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(LAST_EDITOR_PROJECT_ID_KEY);
    const id = typeof raw === "string" ? raw.trim() : "";

    return id.length > 0 ? id : null;
  } catch {
    return null;
  }
}
