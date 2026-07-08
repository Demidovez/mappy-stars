import { useCallback, useState } from "react";
import { toast } from "sonner";

import { duplicateEditorProject, getEditorState, type ProjectSummary } from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { canCreateMoreProjects, isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { projectSummaryFromEditorDuplicate } from "@/shared/lib/projects-list-view";
import { trackUmamiEvent } from "@/shared/lib/umami";

type UseProjectsListCardActionsParams = {
  hasPlusPlan: boolean;
  projectsLength: number;
  subscriptionTier: string | undefined;
  runWithAuth: (action: () => Promise<void> | void) => void;
  showProjectsPlusUpgrade: () => void;
  updateProjectsCache: (updater: (current: ProjectSummary[]) => ProjectSummary[]) => void;
};

export function useProjectsListCardActions({
  hasPlusPlan,
  projectsLength,
  runWithAuth,
  showProjectsPlusUpgrade,
  subscriptionTier,
  updateProjectsCache,
}: UseProjectsListCardActionsParams) {
  const [duplicatingProjectId, setDuplicatingProjectId] = useState<null | string>(null);

  const handleCardDuplicateAuth = useCallback(
    async (project: ProjectSummary) => {
      if (!canCreateMoreProjects(subscriptionTier, projectsLength)) {
        showProjectsPlusUpgrade();

        return;
      }

      setDuplicatingProjectId(project.id);

      try {
        const source = await getEditorState(project.id);
        const copyLabel = `Copy of ${source.name}`;
        const duplicated = await duplicateEditorProject(source, copyLabel);

        updateProjectsCache((prev) => [...prev, projectSummaryFromEditorDuplicate(duplicated, project)]);
        trackUmamiEvent("project_duplicate", { source: "list" });
      } catch (err) {
        if (!hasPlusPlan && isProjectQuotaExceededError(err)) {
          showProjectsPlusUpgrade();

          return;
        }

        toast.error(resolveApiErrorMessage(err, "Could not duplicate the project"), {
          description: resolveApiErrorDescription(err, "Could not duplicate the project"),
        });
      } finally {
        setDuplicatingProjectId(null);
      }
    },
    [
      hasPlusPlan,
      projectsLength,
      setDuplicatingProjectId,
      showProjectsPlusUpgrade,
      subscriptionTier,
      updateProjectsCache,
    ],
  );

  const handleCardDuplicate = useCallback(
    (project: ProjectSummary) => {
      runWithAuth(() => void handleCardDuplicateAuth(project));
    },
    [handleCardDuplicateAuth, runWithAuth],
  );

  return {
    duplicatingProjectId,
    handleCardDuplicate,
  };
}
