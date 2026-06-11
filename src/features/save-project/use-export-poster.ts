import { useState } from "react";

import { createExportJob, downloadExportJob } from "@/shared/api";

/**
 * @param onExported Called after a successful export+download, e.g. to refresh the
 *   credit balance (an export debits credits server-side).
 */
export function useExportPoster(onExported?: () => void) {
  const [isExporting, setIsExporting] = useState(false);

  const exportPoster = async (projectId: string, format: "pdf" | "png") => {
    setIsExporting(true);

    try {
      const job = await createExportJob(projectId, format);

      await downloadExportJob(job.id, `poster-${projectId}.${format}`);
      onExported?.();
    } finally {
      setIsExporting(false);
    }
  };

  return { exportPoster, isExporting };
}
