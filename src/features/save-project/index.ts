import { useState } from "react";

import { type EditorProject } from "@/entities/project";
import {
  saveEditorState,
  createExportJob,
  downloadExportJob,
} from "@/shared/api";

export function useSaveProject() {
  const [isSaving, setIsSaving] = useState(false);

  const save = async (project: EditorProject) => {
    setIsSaving(true);
    try {
      const accessToken =
        localStorage.getItem("mappy-stars-access-token") ||
        JSON.parse(localStorage.getItem("mappy-stars-session") || "{}")
          .accessToken;
      if (!accessToken) throw new Error("No access token");

      const updatedProject = await saveEditorState(accessToken, project);
      return updatedProject;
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
      const accessToken =
        localStorage.getItem("mappy-stars-access-token") ||
        JSON.parse(localStorage.getItem("mappy-stars-session") || "{}")
          .accessToken;
      if (!accessToken) throw new Error("No access token");

      const job = await createExportJob(accessToken, projectId, format);

      // Poll for job completion or just download if immediate (simplified for now)
      // For now, we assume the API returns the job and we might need to wait,
      // but the UI expects a simple async call.

      await downloadExportJob(
        accessToken,
        job.id,
        `poster-${projectId}.${format}`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  return { exportPoster, isExporting };
}
