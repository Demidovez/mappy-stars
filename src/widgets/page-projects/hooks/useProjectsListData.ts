import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { getGuestEditorState, listProjects, type ProjectSummary } from "@/shared/api";
import { ApiRequestError } from "@/shared/api/http-error";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { notifyCurrentGuestProjectAccessChanged } from "@/shared/lib/guest-project-access";
import { useCurrentGuestProjectAccess } from "@/shared/lib/guest-project-access.hooks";
import { clearGuestProjectToken } from "@/shared/lib/guest-project-token";
import {
  useProjectsBackToEditorProjectId,
  useSyncProjectsBackToEditorNavigation,
} from "@/shared/lib/projects-back-to-editor.hooks";
import { readCachedProjectsList, writeCachedProjectsList } from "@/shared/lib/projects-list-cache";
import { projectSummaryFromEditorState, shouldShowProjectsBackToEditor } from "@/shared/lib/projects-list-view";
import { queryKeys } from "@/shared/lib/query-keys";
import { restoreBodyPointerEventsIfStuck } from "@/shared/lib/restore-body-pointer-events";

import { EMPTY_PROJECTS, resolveIsLoadingProjects, resolveProjectsLoadError } from "../projects-list-helpers";

export function useProjectsListData() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const guestAccess = useCurrentGuestProjectAccess();
  const guestProjectId = guestAccess?.projectId;
  const guestToken = guestAccess?.guestToken;

  useSyncProjectsBackToEditorNavigation();

  const backToEditorProjectId = useProjectsBackToEditorProjectId();
  const sessionUserId = session?.user.id;
  const isGuestMode = !sessionUserId && guestProjectId !== undefined && guestToken !== undefined;
  const cachedProjects = sessionUserId ? readCachedProjectsList(sessionUserId) : null;

  const projectsQuery = useQuery({
    enabled: Boolean(sessionUserId),
    placeholderData: cachedProjects ?? undefined,
    queryFn: ({ signal }) => listProjects(signal),
    queryKey: queryKeys.projects(sessionUserId ?? ""),
    refetchOnMount: "always",
  });

  const guestProjectQuery = useQuery({
    enabled: isGuestMode,
    queryFn: ({ signal }) => {
      if (!guestProjectId || !guestToken) {
        throw new Error("Guest project access is unavailable");
      }

      return getGuestEditorState(guestProjectId, guestToken, signal);
    },
    queryKey: queryKeys.guestProjectList(guestProjectId ?? ""),
  });

  const guestProjects = useMemo(() => {
    if (!guestProjectQuery.data) {
      return EMPTY_PROJECTS;
    }

    return [projectSummaryFromEditorState(guestProjectQuery.data)];
  }, [guestProjectQuery.data]);

  const projects = sessionUserId ? (projectsQuery.data ?? EMPTY_PROJECTS) : guestProjects;

  const isLoadingProjects = resolveIsLoadingProjects({
    guestProjectQueryPending: guestProjectQuery.isPending,
    isGuestMode,
    projectsLength: projects.length,
    projectsQueryPending: projectsQuery.isPending,
    sessionUserId,
  });

  const loadError = resolveProjectsLoadError({
    guestProjectQueryError: guestProjectQuery.isError,
    guestProjectQueryErrorValue: guestProjectQuery.error,
    isGuestMode,
    projectsLength: projects.length,
    projectsQueryError: projectsQuery.isError,
    projectsQueryErrorValue: projectsQuery.error,
    sessionUserId,
  });

  const updateProjectsCache = useCallback(
    (updater: (current: ProjectSummary[]) => ProjectSummary[]) => {
      if (!sessionUserId) {
        return;
      }

      queryClient.setQueryData<ProjectSummary[]>(queryKeys.projects(sessionUserId), (current) => {
        const next = updater(current ?? []);

        writeCachedProjectsList(sessionUserId, next);

        return next;
      });
    },
    [queryClient, sessionUserId],
  );

  const showBackToEditor = shouldShowProjectsBackToEditor({
    backToEditorProjectId,
    guestProjectId,
    isGuestMode,
    isLoadingProjects,
    projects,
  });

  const subscriptionTier = session?.user.subscriptionTier;
  const hasPlusPlan = userHasPlusPlan(subscriptionTier);

  useEffect(() => {
    if (!sessionUserId || !projectsQuery.data) {
      return;
    }

    writeCachedProjectsList(sessionUserId, projectsQuery.data);
  }, [projectsQuery.data, sessionUserId]);

  useEffect(() => {
    if (!isGuestMode || !guestProjectQuery.isError || !guestProjectId) {
      return;
    }

    const error = guestProjectQuery.error;

    if (error instanceof ApiRequestError && (error.status === 403 || error.status === 404)) {
      clearGuestProjectToken(guestProjectId);
      notifyCurrentGuestProjectAccessChanged();
      router.replace("/");
    }
  }, [guestProjectId, guestProjectQuery.error, guestProjectQuery.isError, isGuestMode, router]);

  useEffect(() => {
    // Toast only when a refresh fails but stale/cached projects remain visible.
    if (!projectsQuery.isError || projects.length === 0) {
      return;
    }

    toast.error(resolveApiErrorMessage(projectsQuery.error, "Could not refresh your projects"), {
      description: resolveApiErrorDescription(projectsQuery.error, "Could not refresh your projects"),
    });
  }, [projects.length, projectsQuery.error, projectsQuery.isError]);

  useEffect(() => {
    restoreBodyPointerEventsIfStuck();
  }, []);

  const handleRetryLoad = useCallback(() => {
    if (isGuestMode) {
      void guestProjectQuery.refetch();

      return;
    }

    void projectsQuery.refetch();
  }, [guestProjectQuery, isGuestMode, projectsQuery]);

  return {
    backToEditorProjectId,
    guestProjectQuery,
    hasPlusPlan,
    isGuestMode,
    isLoadingProjects,
    loadError,
    projects,
    projectsQuery,
    session,
    sessionUserId,
    showBackToEditor,
    subscriptionTier,
    updateProjectsCache,
    handleRetryLoad,
  };
}
