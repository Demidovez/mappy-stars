import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { restoreBodyPointerEventsIfStuck } from "@/shared/lib/restore-body-pointer-events";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { ProjectDeleteDialog } from "./ProjectDeleteDialog";
import { ProjectRenameDialog } from "./ProjectRenameDialog";
import { ProjectsListBody } from "./ProjectsListBody";
import { ProjectsListHeader } from "./ProjectsListHeader";
import { ProjectsPlusUpgradeDialog } from "./ProjectsPlusUpgradeDialog";

export const ProjectsListContent = () => {
  const router = useRouter();
  const { session } = useAuth();

  useSyncProjectsBackToEditorNavigation();

  const backToEditorProjectId = useProjectsBackToEditorProjectId();
  const sessionUserId = session?.user.id;
  const cachedProjects = sessionUserId ? readCachedProjectsList(sessionUserId) : null;
  const [projects, setProjects] = useState<ProjectSummary[]>(() => cachedProjects ?? []);

  const [loadedForUserId, setLoadedForUserId] = useState<null | string>(() =>
    cachedProjects && sessionUserId ? sessionUserId : null,
  );

  const [loadError, setLoadError] = useState<null | string>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  // Tracks whether we have a list to show (cached or previously loaded). When true, a
  // failed refresh keeps the visible list and only toasts; when false, a failed load
  // surfaces a full error state so it can never masquerade as an empty project list.
  const hasLoadedListRef = useRef<boolean>(Boolean(cachedProjects && sessionUserId));
  const [renameTarget, setRenameTarget] = useState<null | ProjectSummary>(null);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [projectDialogError, setProjectDialogError] = useState<null | string>(null);
  const [duplicatingProjectId, setDuplicatingProjectId] = useState<null | string>(null);
  const [deleteTarget, setDeleteTarget] = useState<null | ProjectSummary>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const [plusUpgradeRequested, setPlusUpgradeRequested] = useState(false);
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
        if (cancelled) {
          return;
        }

        hasLoadedListRef.current = true;
        setProjects(data);
        setLoadError(null);
        setLoadedForUserId(sessionUserId);
      })
      .catch((err) => {
        if (cancelled) {
          return;
        }

        if (hasLoadedListRef.current) {
          // A known list is already on screen (cached or previously loaded) — keep it
          // and surface the refresh failure without hiding data the user can still use.
          toast.error(resolveApiErrorMessage(err, "Could not refresh your projects"), {
            description: resolveApiErrorDescription(err, "Could not refresh your projects"),
          });

          return;
        }

        // Nothing to show yet: render a full error state (with retry) instead of
        // silently resolving into the empty "no projects yet" view.
        setLoadError(resolveApiErrorMessage(err, "Could not load your projects"));
      });

    return () => {
      cancelled = true;
    };
  }, [sessionUserId, reloadNonce]);

  useEffect(() => {
    restoreBodyPointerEventsIfStuck();
  }, []);

  const sortOptions = useMemo(
    () => [
      { value: "updated-desc" as const, label: "Last saved (newest)" },
      { value: "updated-asc" as const, label: "Last saved (oldest)" },
      { value: "name-asc" as const, label: "Name (A–Z)" },
      { value: "name-desc" as const, label: "Name (Z–A)" },
      { value: "created-desc" as const, label: "Date created (newest)" },
    ],
    [],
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

  const handleRetryLoad = useCallback(() => {
    // Clearing the error drops back to the loading skeleton while the refetch runs.
    setLoadError(null);
    setReloadNonce((nonce) => nonce + 1);
  }, []);

  const subscriptionTier = session?.user.subscriptionTier;
  const hasPlusPlan = userHasPlusPlan(subscriptionTier);
  const plusUpgradeOpen = plusUpgradeRequested && !canCreateMoreProjects(subscriptionTier, projects.length);

  const showProjectsPlusUpgrade = useCallback(() => {
    setPlusUpgradeRequested(true);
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

      toast.error(resolveApiErrorMessage(err, "Could not create the project"), {
        description: resolveApiErrorDescription(err, "Could not create the project"),
      });
    } finally {
      setCreatePending(false);
    }
  }, [createPending, hasPlusPlan, projects.length, router, showProjectsPlusUpgrade, subscriptionTier]);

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
      setProjectDialogError(resolveApiErrorMessage(err, "Could not update the project"));
    } finally {
      setRenameSaving(false);
    }
  }, [renameName, renameTarget, session]);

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
      window.setTimeout(() => {
        restoreBodyPointerEventsIfStuck();
      }, 150);
    } catch (err) {
      toast.error(resolveApiErrorMessage(err, "Could not delete the project"), {
        description: resolveApiErrorDescription(err, "Could not delete the project"),
      });
    } finally {
      setDeleteSaving(false);
    }
  }, [deleteTarget, session]);

  const handleCardDuplicate = useCallback(
    async (project: ProjectSummary) => {
      if (!canCreateMoreProjects(subscriptionTier, projects.length)) {
        showProjectsPlusUpgrade();

        return;
      }

      setDuplicatingProjectId(project.id);

      try {
        const source = await getEditorState(project.id);
        const copyLabel = `Copy of ${source.name}`;
        const duplicated = await duplicateEditorProject(source, copyLabel);

        setProjects((prev) => [...prev, projectSummaryFromEditorDuplicate(duplicated, project)]);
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
    [hasPlusPlan, projects.length, showProjectsPlusUpgrade, subscriptionTier],
  );

  const handleCardRename = useCallback((project: ProjectSummary) => {
    setRenameTarget(project);
    setRenameName(project.name);
    setProjectDialogError(null);
  }, []);

  const handleCardDelete = useCallback((project: ProjectSummary) => {
    window.setTimeout(() => {
      setDeleteTarget(project);
    }, 0);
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

        <ProjectsListBody
          deleteSaving={deleteSaving}
          duplicatingProjectId={duplicatingProjectId}
          isEmpty={projects.length === 0}
          isLoading={isLoadingProjects}
          loadError={loadError}
          onCardDelete={handleCardDelete}
          onCardDuplicate={handleCardDuplicate}
          onCardRename={handleCardRename}
          onRetryLoad={handleRetryLoad}
          onSearchQueryChange={handleSearchQueryChange}
          onSortOptionChange={handleSortOptionChange}
          searchQuery={searchQuery}
          showSearchNoResults={showSearchNoResults}
          showToolbar={showProjectsToolbar}
          sortOption={sortOption}
          sortOptions={sortOptions}
          visibleProjects={visibleProjects}
        />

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
          projectName={deleteTarget?.name}
          saving={deleteSaving}
        />

        <ProjectsPlusUpgradeDialog
          onOpenChange={setPlusUpgradeRequested}
          open={plusUpgradeOpen}
          soleProjectId={projects.length === 1 ? (projects[0]?.id ?? null) : null}
        />
      </div>
    </div>
  );
};
