import { useEffect } from "react";

/**
 * Warns the user (native browser prompt) before closing/reloading the tab while there are
 * unsaved edits — covers the window between an edit and the debounced autosave, and the
 * after-a-failed-save case, where work would otherwise be lost silently (H16 tail). The
 * listener is only attached while `hasUnsavedChanges` is true, so clean sessions never prompt.
 */
export function useBeforeUnloadWarning(hasUnsavedChanges: boolean): void {
  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Legacy browsers require returnValue to be set to trigger the prompt.
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);

    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsavedChanges]);
}
