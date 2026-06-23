import { ArrowLeft, Loader2Icon, Plus } from "lucide-react";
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
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import {
  useProjectsBackToEditorProjectId,
  useSyncProjectsBackToEditorNavigation,
} from "@/shared/lib/projects-back-to-editor.hooks";
import { readCachedProjectsList, writeCachedProjectsList } from "@/shared/lib/projects-list-cache";
import {
  DEFAULT_PROJECTS_LIST_SORT,
  prepareProjectsList,
  type ProjectsListSortOption,
} from "@/shared/lib/projects-list-view";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Button, Card, CardContent } from "@/shared/ui";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { EmptyProjectsIllustration } from "./EmptyProjectsIllustration";
import { ProjectCard } from "./ProjectCard";
import { ProjectDeleteDialog } from "./ProjectDeleteDialog";
import { ProjectDescriptionDialog } from "./ProjectDescriptionDialog";
import { ProjectRenameDialog } from "./ProjectRenameDialog";
import { ProjectsListToolbar } from "./ProjectsListToolbar";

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
  const [descriptionTarget, setDescriptionTarget] = useState<null | ProjectSummary>(null);
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [descriptionSaving, setDescriptionSaving] = useState(false);
  const [projectDialogError, setProjectDialogError] = useState<null | string>(null);
  const [duplicatingProjectId, setDuplicatingProjectId] = useState<null | string>(null);
  const [deleteTarget, setDeleteTarget] = useState<null | ProjectSummary>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [createPending, setCreatePending] = useState(false);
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

  const handleCreateProject = useCallback(async () => {
    if (createPending) {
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

      toast.error(resolveApiErrorMessage(err, { locale, t }, "createProjectFailed"), {
        description: resolveApiErrorDescription(err, { locale, t }, "createProjectFailed"),
      });
    } finally {
      setCreatePending(false);
    }
  }, [createPending, locale, router, t]);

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

  const handleDescriptionDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDescriptionTarget(null);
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

  const handleDescriptionDraftChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescriptionDraft(event.target.value);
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

  const handleDescriptionCancelClick = useCallback(() => {
    setDescriptionTarget(null);
  }, []);

  const handleDescriptionSaveClick = useCallback(async () => {
    if (!session || !descriptionTarget) {
      return;
    }

    setDescriptionSaving(true);
    setProjectDialogError(null);

    try {
      const updated = await updateProject(descriptionTarget.id, {
        description: descriptionDraft.trim() || "",
      });

      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      trackUmamiEvent("project_description_save", { source: "projects_list" });
      setDescriptionTarget(null);
    } catch (err) {
      setProjectDialogError(resolveApiErrorMessage(err, { locale, t }, "projectUpdateFailed"));
    } finally {
      setDescriptionSaving(false);
    }
  }, [descriptionTarget, descriptionDraft, session, locale, t]);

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
      setDuplicatingProjectId(project.id);

      try {
        const source = await getEditorState(project.id);
        const copyLabel = locale === "ru" ? `Копия: ${source.name}` : `Copy of ${source.name}`;
        const duplicated = await duplicateEditorProject(source, copyLabel);

        trackUmamiEvent("project_duplicate", { source: "list" });
        router.push(`/projects/${duplicated.id}`);
      } catch (err) {
        toast.error(resolveApiErrorMessage(err, { locale, t }, "duplicateProjectFailed"), {
          description: resolveApiErrorDescription(err, { locale, t }, "duplicateProjectFailed"),
        });
      } finally {
        setDuplicatingProjectId(null);
      }
    },
    [locale, router, t],
  );

  const handleCardRename = useCallback((project: ProjectSummary) => {
    setRenameTarget(project);
    setRenameName(project.name);
    setProjectDialogError(null);
  }, []);

  const handleCardEditDescription = useCallback((project: ProjectSummary) => {
    setDescriptionTarget(project);
    setDescriptionDraft(project.description ?? "");
    setProjectDialogError(null);
  }, []);

  const handleCardDelete = useCallback((project: ProjectSummary) => {
    setDeleteTarget(project);
  }, []);

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {showBackToEditor ? (
              <Button
                aria-label={t("backToEditor")}
                className="size-9 shrink-0 text-[#00373e] hover:bg-[#00373e]/10"
                onClick={handleBackToEditor}
                size="icon"
                type="button"
                variant="ghost"
              >
                <ArrowLeft aria-hidden className="size-5 shrink-0" strokeWidth={2.5} />
              </Button>
            ) : null}
            <h1 className="text-3xl font-bold tracking-tight">{t("projects")}</h1>
          </div>
          <PrimaryButton
            className="h-10! min-w-0! px-6! text-base! font-medium!"
            disabled={createPending}
            loading={createPending}
            onClick={handleCreateProjectHeaderClick}
          >
            <Plus aria-hidden className="size-4 shrink-0" />
            {t("createProject")}
          </PrimaryButton>
        </div>

        {isLoadingProjects ? (
          <div aria-label={t("loading")} className="flex min-h-[40vh] items-center justify-center" role="status">
            <Loader2Icon aria-hidden className="size-8 animate-spin text-muted-foreground motion-reduce:animate-none" />
          </div>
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
                {visibleProjects.map((project) => (
                  <ProjectCard
                    deleteLabel={t("deleteProject")}
                    deleteSaving={deleteSaving}
                    duplicateLabel={t("duplicateProject")}
                    duplicatingProjectId={duplicatingProjectId}
                    editDescriptionLabel={t("editProjectDescription")}
                    key={project.id}
                    lastSavedLabel={t("lastSaved")}
                    menuAriaLabel={t("projectMenuAriaLabel")}
                    onDelete={handleCardDelete}
                    onDuplicate={handleCardDuplicate}
                    onEditDescription={handleCardEditDescription}
                    onRename={handleCardRename}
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

        <ProjectDescriptionDialog
          draft={descriptionDraft}
          error={projectDialogError}
          onCancel={handleDescriptionCancelClick}
          onDraftChange={handleDescriptionDraftChange}
          onOpenChange={handleDescriptionDialogOpenChange}
          onSave={handleDescriptionSaveClick}
          open={descriptionTarget !== null}
          saving={descriptionSaving}
        />

        <ProjectDeleteDialog
          onCancel={handleDeleteCancelClick}
          onConfirm={handleDeleteConfirmClick}
          onOpenChange={handleDeleteDialogOpenChange}
          open={deleteTarget !== null}
          saving={deleteSaving}
        />
      </div>
    </div>
  );
};
