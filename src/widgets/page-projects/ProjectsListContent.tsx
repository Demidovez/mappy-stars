import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import {
  createProject,
  deleteProject,
  duplicateEditorProject,
  getEditorState,
  listProjects,
  type ProjectSummary,
  updateProject,
} from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import {
  useProjectsBackToEditorProjectId,
  useSyncProjectsBackToEditorNavigation,
} from "@/shared/lib/projects-back-to-editor.hooks";
import { canCreateMoreProjects, isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { readCachedProjectsList, writeCachedProjectsList } from "@/shared/lib/projects-list-cache";
import {
  DEFAULT_PROJECTS_LIST_SORT,
  prepareProjectsList,
  type ProjectsListSortOption,
  projectSummaryFromEditorDuplicate,
} from "@/shared/lib/projects-list-view";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Card, CardContent } from "@/shared/ui";

import { EmptyProjectsIllustration } from "./EmptyProjectsIllustration";
import { ProjectCard } from "./ProjectCard";
import { ProjectCardSkeleton } from "./ProjectCardSkeleton";
import { ProjectDeleteDialog } from "./ProjectDeleteDialog";
import { ProjectRenameDialog } from "./ProjectRenameDialog";
import { ProjectsListHeader } from "./ProjectsListHeader";
import { ProjectsListToolbar } from "./ProjectsListToolbar";
import { ProjectsListToolbarSkeleton } from "./ProjectsListToolbarSkeleton";
import { ProjectsPlusUpgradeDialog } from "./ProjectsPlusUpgradeDialog";

/** First grid row: 1 col (default), 2 cols (sm), 3 cols (xl). */
const ABOVE_FOLD_PROJECT_CARD_COUNT = 3;

export const ProjectsListContent = () => {
  const router = useRouter();
  const { session } = useAuth();
  const { t, locale } = useLocale();

  useSyncProjectsBackToEditorNavigation();

  const backToEditorProjectId = useProjectsBackToEditorProjectId();
  const sessionUserId = session?.user.id;
  const cachedProjects = sessionUserId ? readCachedProjectsList(sessionUserId) : null;
  const [projects, setProjects] = useState<ProjectSummary[]>(() => cachedProjects ?? []);

  const [loadedForUserId, setLoadedForUserId] = useState<null | string>(() =>
    cachedProjects && sessionUserId ? sessionUserId : null,
  );

  const [renameTarget, setRenameTarget] = useState<null | ProjectSummary>(null);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [projectDialogError, setProjectDialogError] = useState<null | string>(null);
  const [duplicatingProjectId, setDuplicatingProjectId] = useState<null | string>(null);
  const [deleteTarget, setDeleteTarget] = useState<null | ProjectSummary>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const [plusUpgradeOpen, setPlusUpgradeOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<ProjectsListSortOption>(DEFAULT_PROJECTS_LIST_SORT);
  const isLoadingProjects = sessionUserId !== undefined && loadedForUserId !== sessionUserId;

  const showBackToEditor =
    backToEditorProjectId !== null &&
    (isLoadingProjects || projects.some((project) => project.id === backToEditorProjectId));

  useEffect(() => {
    if (!sessionUserId || loadedForUserId !== sessionUserId) {
      return;
    }

    writeCachedProjectsList(sessionUserId, projects);
  }, [loadedForUserId, projects, sessionUserId]);

  useEffect(() => {
    if (!sessionUserId) {
      return;
    }

    let cancelled = false;

    void listProjects()
      .then((data) => {
        if (!cancelled) {
          setProjects(data);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedForUserId(sessionUserId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionUserId]);

  const sortOptions = useMemo(
    () => [
      { value: "updated-desc" as const, label: t("projectsSortUpdatedDesc") },
      { value: "updated-asc" as const, label: t("projectsSortUpdatedAsc") },
      { value: "name-asc" as const, label: t("projectsSortNameAsc") },
      { value: "name-desc" as const, label: t("projectsSortNameDesc") },
      { value: "created-desc" as const, label: t("projectsSortCreatedDesc") },
    ],
    [t],
  );

  const visibleProjects = useMemo(
    () => prepareProjectsList(projects, searchQuery, sortOption),
    [projects, searchQuery, sortOption],
  );

  const showProjectsToolbar = projects.length > 0;
  const showSearchNoResults = showProjectsToolbar && visibleProjects.length === 0;

  const handleSearchQueryChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleSortOptionChange = useCallback((sort: ProjectsListSortOption) => {
    setSortOption(sort);
  }, []);

  const subscriptionTier = session?.user.subscriptionTier;
  const hasPlusPlan = userHasPlusPlan(subscriptionTier);

  const showProjectsPlusUpgrade = useCallback(() => {
    setPlusUpgradeOpen(true);
  }, []);

  const handleCreateProject = useCallback(async () => {
    if (createPending) {
      return;
    }

    if (!canCreateMoreProjects(subscriptionTier, projects.length)) {
      showProjectsPlusUpgrade();

      return;
    }

    trackUmamiEvent("create_project_click", { source: "projects_list_header" });
    setCreatePending(true);

    try {
      const project = await createProject();

      try {
        window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
      } catch {
        // ignore quota / private mode
      }

      trackUmamiEvent("project_created", { mode: "auth" });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      trackUmamiEvent("project_create_failed", { mode: "auth" });

      if (!hasPlusPlan && isProjectQuotaExceededError(err)) {
        showProjectsPlusUpgrade();

        return;
      }

      toast.error(resolveApiErrorMessage(err, { locale, t }, "createProjectFailed"), {
        description: resolveApiErrorDescription(err, { locale, t }, "createProjectFailed"),
      });
    } finally {
      setCreatePending(false);
    }
  }, [createPending, hasPlusPlan, locale, projects.length, router, showProjectsPlusUpgrade, subscriptionTier, t]);

  const handleBackToEditor = useCallback(() => {
    if (!backToEditorProjectId) {
      return;
    }

    trackUmamiEvent("nav_editor", { source: "projects_list_back" });
    router.push(`/projects/${backToEditorProjectId}`);
  }, [backToEditorProjectId, router]);

  const handleCreateProjectHeaderClick = useCallback(() => {
    void handleCreateProject();
  }, [handleCreateProject]);

  const handleRenameDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setRenameTarget(null);
      setProjectDialogError(null);
    }
  }, []);

  const handleDeleteDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDeleteTarget(null);
    }
  }, []);

  const handleRenameNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setRenameName(event.target.value);
  }, []);

  const handleRenameCancelClick = useCallback(() => {
    setRenameTarget(null);
  }, []);

  const handleRenameSaveClick = useCallback(async () => {
    if (!session || !renameTarget) {
      return;
    }

    const trimmed = renameName.trim();

    if (!trimmed) {
      return;
    }

    setRenameSaving(true);
    setProjectDialogError(null);

    try {
      const updated = await updateProject(renameTarget.id, { name: trimmed });

      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      trackUmamiEvent("project_rename_save", { source: "projects_list" });
      setRenameTarget(null);
    } catch (err) {
      setProjectDialogError(resolveApiErrorMessage(err, { locale, t }, "projectUpdateFailed"));
    } finally {
      setRenameSaving(false);
    }
  }, [renameTarget, renameName, session, locale, t]);

  const handleDeleteCancelClick = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const handleDeleteConfirmClick = useCallback(async () => {
    if (!session || !deleteTarget) {
      return;
    }

    setDeleteSaving(true);

    try {
      await deleteProject(deleteTarget.id);
      trackUmamiEvent("project_delete_confirm", { source: "projects_list" });

      const removedId = deleteTarget.id;

      setDeleteTarget(null);
      setProjects((prev) => prev.filter((p) => p.id !== removedId));
    } catch (err) {
      toast.error(resolveApiErrorMessage(err, { locale, t }, "deleteProjectFailed"), {
        description: resolveApiErrorDescription(err, { locale, t }, "deleteProjectFailed"),
      });
    } finally {
      setDeleteSaving(false);
    }
  }, [deleteTarget, session, locale, t]);

  const handleCardDuplicate = useCallback(
    async (project: ProjectSummary) => {
      if (!canCreateMoreProjects(subscriptionTier, projects.length)) {
        showProjectsPlusUpgrade();

        return;
      }

      setDuplicatingProjectId(project.id);

      try {
        const source = await getEditorState(project.id);
        const copyLabel = locale === "ru" ? `Копия: ${source.name}` : `Copy of ${source.name}`;
        const duplicated = await duplicateEditorProject(source, copyLabel);

        setProjects((prev) => [...prev, projectSummaryFromEditorDuplicate(duplicated, project)]);
        trackUmamiEvent("project_duplicate", { source: "list" });
      } catch (err) {
        if (!hasPlusPlan && isProjectQuotaExceededError(err)) {
          showProjectsPlusUpgrade();

          return;
        }

        toast.error(resolveApiErrorMessage(err, { locale, t }, "duplicateProjectFailed"), {
          description: resolveApiErrorDescription(err, { locale, t }, "duplicateProjectFailed"),
        });
      } finally {
        setDuplicatingProjectId(null);
      }
    },
    [hasPlusPlan, locale, projects.length, showProjectsPlusUpgrade, subscriptionTier, t],
  );

  const handleCardRename = useCallback((project: ProjectSummary) => {
    setRenameTarget(project);
    setRenameName(project.name);
    setProjectDialogError(null);
  }, []);

  const handleCardDelete = useCallback((project: ProjectSummary) => {
    setDeleteTarget(project);
  }, []);

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <ProjectsListHeader
          createDisabled={isLoadingProjects}
          createPending={createPending}
          onBackToEditor={handleBackToEditor}
          onCreateClick={handleCreateProjectHeaderClick}
          showBackToEditor={showBackToEditor}
        />

        {isLoadingProjects ? (
          <>
            <ProjectsListToolbarSkeleton />
            <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <ProjectCardSkeleton key={index} />
              ))}
            </div>
          </>
        ) : (
          <>
            {showProjectsToolbar ? (
              <ProjectsListToolbar
                noResultsLabel={t("projectsSearchNoResults")}
                onSearchQueryChange={handleSearchQueryChange}
                onSortOptionChange={handleSortOptionChange}
                searchPlaceholder={t("projectsSearchPlaceholder")}
                searchQuery={searchQuery}
                showNoResults={showSearchNoResults}
                sortLabel={t("projectsSortLabel")}
                sortOption={sortOption}
                sortOptions={sortOptions}
              />
            ) : null}

            {projects.length === 0 ? (
              <Card className="rounded-[50px] border-0 shadow-none ring-0">
                <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
                  <p className="text-lg text-muted-foreground">{t("emptyProjects")}</p>
                  <EmptyProjectsIllustration className="h-auto w-40 text-muted-foreground/35" />
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProjects.map((project, index) => (
                  <ProjectCard
                    deleteLabel={t("deleteProject")}
                    deleteSaving={deleteSaving}
                    duplicateLabel={t("duplicateProject")}
                    duplicatingProjectId={duplicatingProjectId}
                    key={project.id}
                    lastSavedLabel={t("lastSaved")}
                    menuAriaLabel={t("projectMenuAriaLabel")}
                    onDelete={handleCardDelete}
                    onDuplicate={handleCardDuplicate}
                    onRename={handleCardRename}
                    priority={index < ABOVE_FOLD_PROJECT_CARD_COUNT}
                    project={project}
                    renameLabel={t("renameProject")}
                  />
                ))}
              </div>
            )}
          </>
        )}

        <ProjectRenameDialog
          error={projectDialogError}
          name={renameName}
          onCancel={handleRenameCancelClick}
          onNameChange={handleRenameNameChange}
          onOpenChange={handleRenameDialogOpenChange}
          onSave={handleRenameSaveClick}
          open={renameTarget !== null}
          saving={renameSaving}
        />

        <ProjectDeleteDialog
          onCancel={handleDeleteCancelClick}
          onConfirm={handleDeleteConfirmClick}
          onOpenChange={handleDeleteDialogOpenChange}
          open={deleteTarget !== null}
          saving={deleteSaving}
        />

        <ProjectsPlusUpgradeDialog
          onOpenChange={setPlusUpgradeOpen}
          open={plusUpgradeOpen}
          soleProjectId={projects.length === 1 ? (projects[0]?.id ?? null) : null}
        />
      </div>
    </div>
  );
};
