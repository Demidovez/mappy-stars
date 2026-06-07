import { useState } from "react";

import { createExportJob, downloadExportJob } from "@/shared/api";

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
