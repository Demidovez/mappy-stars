import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { createProject, type ProjectSummary } from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { canCreateMoreProjects, isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { projectSummaryFromEditorState, upsertProjectSummaryInList } from "@/shared/lib/projects-list-view";
import { trackUmamiEvent } from "@/shared/lib/umami";

type CreateProjectVariant = "base" | "blank";

type UseProjectsListCreateParams = {
  backToEditorProjectId: null | string;
  hasPlusPlan: boolean;
  projectsLength: number;
  subscriptionTier: string | undefined;
  runWithAuth: (action: () => Promise<void> | void) => void;
  updateProjectsCache: (updater: (current: ProjectSummary[]) => ProjectSummary[]) => void;
};

export function useProjectsListCreate({
  backToEditorProjectId,
  hasPlusPlan,
  projectsLength,
  runWithAuth,
  subscriptionTier,
  updateProjectsCache,
}: UseProjectsListCreateParams) {
  const router = useRouter();
  const [createPending, setCreatePending] = useState(false);
  const [plusUpgradeRequested, setPlusUpgradeRequested] = useState(false);
  const plusUpgradeOpen = plusUpgradeRequested && !canCreateMoreProjects(subscriptionTier, projectsLength);

  const showProjectsPlusUpgrade = useCallback(() => {
    setPlusUpgradeRequested(true);
  }, [setPlusUpgradeRequested]);

  const handleCreateProject = useCallback(
    async (variant: CreateProjectVariant) => {
      if (createPending) {
        return;
      }

      if (!canCreateMoreProjects(subscriptionTier, projectsLength)) {
        showProjectsPlusUpgrade();

        return;
      }

      trackUmamiEvent("create_project_click", { source: "projects_list_header", variant });
      setCreatePending(true);

      try {
        const project = await createProject({ variant });

        updateProjectsCache((current) => upsertProjectSummaryInList(current, projectSummaryFromEditorState(project)));

        try {
          window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
        } catch {
          // ignore quota / private mode
        }

        trackUmamiEvent("project_created", { mode: "auth", variant });
        router.push(`/projects/${project.id}`);
      } catch (err) {
        trackUmamiEvent("project_create_failed", { mode: "auth", variant });

        if (!hasPlusPlan && isProjectQuotaExceededError(err)) {
          showProjectsPlusUpgrade();

          return;
        }

        toast.error(resolveApiErrorMessage(err, "Could not create the project"), {
          description: resolveApiErrorDescription(err, "Could not create the project"),
        });
      } finally {
        setCreatePending(false);
      }
    },
    [
      createPending,
      hasPlusPlan,
      projectsLength,
      router,
      setCreatePending,
      showProjectsPlusUpgrade,
      subscriptionTier,
      updateProjectsCache,
    ],
  );

  const handleCreateBlankHeaderClick = useCallback(() => {
    runWithAuth(() => void handleCreateProject("blank"));
  }, [handleCreateProject, runWithAuth]);

  const handleCreateBaseHeaderClick = useCallback(() => {
    runWithAuth(() => void handleCreateProject("base"));
  }, [handleCreateProject, runWithAuth]);

  const handleBackToEditor = useCallback(() => {
    if (!backToEditorProjectId) {
      return;
    }

    trackUmamiEvent("nav_editor", { source: "projects_list_back" });
    router.push(`/projects/${backToEditorProjectId}`);
  }, [backToEditorProjectId, router]);

  return {
    createPending,
    handleBackToEditor,
    handleCreateBaseHeaderClick,
    handleCreateBlankHeaderClick,
    plusUpgradeOpen,
    setPlusUpgradeRequested,
    showProjectsPlusUpgrade,
  };
}
