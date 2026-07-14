import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { createProjectFromTemplate, type ProjectSummary } from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { canCreateMoreProjects, isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { projectSummaryFromEditorState, upsertProjectSummaryInList } from "@/shared/lib/projects-list-view";
import { trackUmamiEvent } from "@/shared/lib/umami";

type UseProjectsListCreateFromTemplateParams = {
  hasPlusPlan: boolean;
  projectsLength: number;
  subscriptionTier: string | undefined;
  runWithAuth: (action: () => Promise<void> | void) => void;
  showProjectsPlusUpgrade: () => void;
  updateProjectsCache: (updater: (current: ProjectSummary[]) => ProjectSummary[]) => void;
};

export function useProjectsListCreateFromTemplate({
  hasPlusPlan,
  projectsLength,
  runWithAuth,
  showProjectsPlusUpgrade,
  subscriptionTier,
  updateProjectsCache,
}: UseProjectsListCreateFromTemplateParams) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [createPending, setCreatePending] = useState(false);

  const handlePickerOpenChange = useCallback((open: boolean) => {
    setPickerOpen(open);
  }, []);

  const handleOpenPickerClick = useCallback(() => {
    runWithAuth(() => {
      if (!canCreateMoreProjects(subscriptionTier, projectsLength)) {
        showProjectsPlusUpgrade();

        return;
      }

      trackUmamiEvent("project_template_picker_open", { source: "projects_list_header" });
      setPickerOpen(true);
    });
  }, [projectsLength, runWithAuth, showProjectsPlusUpgrade, subscriptionTier]);

  const handleCreateFromTemplate = useCallback(
    async (templateId: string) => {
      if (createPending) {
        return;
      }

      if (!canCreateMoreProjects(subscriptionTier, projectsLength)) {
        showProjectsPlusUpgrade();
        setPickerOpen(false);

        return;
      }

      setCreatePending(true);

      try {
        const project = await createProjectFromTemplate(templateId);

        updateProjectsCache((current) => upsertProjectSummaryInList(current, projectSummaryFromEditorState(project)));

        try {
          window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
        } catch {
          // ignore quota / private mode
        }

        trackUmamiEvent("project_created", { mode: "auth", source: "template" });
        setPickerOpen(false);
        router.push(`/projects/${project.id}`);
      } catch (err) {
        trackUmamiEvent("project_create_failed", { mode: "auth", source: "template" });

        if (!hasPlusPlan && isProjectQuotaExceededError(err)) {
          showProjectsPlusUpgrade();
          setPickerOpen(false);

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
      showProjectsPlusUpgrade,
      subscriptionTier,
      updateProjectsCache,
    ],
  );

  return {
    createFromTemplatePending: createPending,
    handleCreateFromTemplate,
    handleOpenTemplatePickerClick: handleOpenPickerClick,
    handleTemplatePickerOpenChange: handlePickerOpenChange,
    templatePickerOpen: pickerOpen,
  };
}
