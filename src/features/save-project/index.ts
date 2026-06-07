import { useState } from "react";

import { type EditorProject } from "@/entities/project";
import {
  saveEditorState,
  createExportJob,
  downloadExportJob,
} from "@/shared/api";

export function useSaveProject(guestToken?: string | null) {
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

export function useExportPoster() {
  const [isExporting, setIsExporting] = useState(false);

  const exportPoster = async (projectId: string, format: "png" | "pdf") => {
    setIsExporting(true);

    try {
      const job = await createExportJob(projectId, format);

      await downloadExportJob(job.id, `poster-${projectId}.${format}`);
    } finally {
      setIsExporting(false);
    }
  };

  return { exportPoster, isExporting };
}
