import { useState } from "react";
import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { saveEditorState, createExportJob, downloadExportJob } from "@/shared/api";
import { EditorProject } from "@/entities/project";

export function useSaveProject() {
  const { session } = useAuth();
  const { t } = useLocale();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (project: EditorProject) => {
    if (!session) throw new Error(t("authHint"));
    setIsSaving(true);
    try {
      return await saveEditorState(session.accessToken, project);
    } finally {
      setIsSaving(false);
    }
  };

  return { save, isSaving };
}

export function useExportPoster() {
  const { session } = useAuth();
  const { t } = useLocale();
  const [isExporting, setIsExporting] = useState(false);

  const exportPoster = async (projectId: string, format: "png" | "pdf") => {
    if (!session) throw new Error(t("authHint"));
    if (session.user.subscriptionTier !== "PRO") throw new Error(t("proRequired"));
    
    setIsExporting(true);
    try {
      const job = await createExportJob(session.accessToken, projectId, format);
      if (job.status === "completed" && job.fileName) {
        await downloadExportJob(session.accessToken, job.id, job.fileName);
      }
      return job;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportPoster, isExporting };
}
