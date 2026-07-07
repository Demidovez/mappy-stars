import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { createExportJob, downloadExportArtifact, getExportJob } from "@/shared/api";
import { queryKeys } from "@/shared/lib/query-keys";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { waitForExportJobReady } from "@/shared/lib/wait-for-export-job";

/**
 * @param onExported Called after a successful export+download, e.g. to refresh the
 *   credit balance (an export debits credits server-side).
 */
export function useExportPoster(onExported?: () => void) {
  const queryClient = useQueryClient();

  const exportMutation = useMutation({
    mutationFn: async ({
      fileName,
      format,
      projectId,
    }: {
      fileName: string;
      format: "pdf" | "png";
      projectId: string;
    }) => {
      const created = await createExportJob(projectId, format);

      await waitForExportJobReady({
        fetchJob: (jobId) =>
          queryClient.fetchQuery({
            queryFn: ({ signal }) => getExportJob(jobId, signal),
            queryKey: queryKeys.exportJob(jobId),
            staleTime: 0,
          }),
        jobId: created.id,
      });

      await downloadExportArtifact(created.id, fileName);

      return { reused: created.reused === true };
    },
    onSuccess: (result, variables) => {
      trackUmamiEvent("export_complete", { format: variables.format });

      if (!result.reused) {
        onExported?.();
      }
    },
    onError: (error, variables) => {
      trackUmamiEvent("export_failed", { format: variables.format });
      reportUnexpectedError(error, { feature: "export", surface: "client", format: variables.format });
    },
  });

  const exportPoster = useCallback(
    async (projectId: string, format: "pdf" | "png") => {
      await exportMutation.mutateAsync({
        fileName: `poster-${projectId}.${format}`,
        format,
        projectId,
      });
    },
    [exportMutation],
  );

  return { exportPoster, isExporting: exportMutation.isPending };
}
