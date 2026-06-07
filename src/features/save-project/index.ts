import { useState } from "react";

import { type EditorProject } from "@/entities/project";
import { createExportJob, downloadExportJob, saveEditorState } from "@/shared/api";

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

export function useExportPoster() {
  const [isExporting, setIsExporting] = useState(false);

  const exportPoster = async (projectId: string, format: "pdf" | "png") => {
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
