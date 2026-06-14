import { useState } from "react";

import { createExportJob, downloadExportJob } from "@/shared/api";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";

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
      trackUmamiEvent("export_complete", { format });
      onExported?.();
    } catch (error) {
      trackUmamiEvent("export_failed", { format });
      reportUnexpectedError(error, { feature: "export", surface: "client", format });
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportPoster, isExporting };
}
