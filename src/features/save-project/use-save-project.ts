import { useState } from "react";

import { type EditorProject } from "@/entities/project";
import { saveEditorState } from "@/shared/api";

export function useSaveProject(guestToken?: null | string) {
  const [isSaving, setIsSaving] = useState(false);

  const save = async (project: EditorProject) => {
    setIsSaving(true);

    try {
      return await saveEditorState(project, guestToken ?? undefined);
    } finally {
      setIsSaving(false);
    }
  };

  return { save, isSaving };
}
