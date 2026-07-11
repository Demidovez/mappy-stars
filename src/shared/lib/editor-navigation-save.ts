type EditorNavigationSave = () => Promise<void>;

let activeEditorNavigationSave: EditorNavigationSave | null = null;

/**
 * Registers the active editor's save routine so workspace navigation can wait
 * for pending edits before unmounting the editor.
 */
export function registerEditorNavigationSave(save: EditorNavigationSave): () => void {
  activeEditorNavigationSave = save;

  return () => {
    if (activeEditorNavigationSave === save) {
      activeEditorNavigationSave = null;
    }
  };
}

export async function saveEditorBeforeNavigation(): Promise<void> {
  await activeEditorNavigationSave?.();
}
