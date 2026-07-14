import { type QueryClient } from "@tanstack/react-query";

import { type EditorProject, type ProjectSummary } from "@/shared/api";
import { readCachedProjectsList, writeCachedProjectsList } from "@/shared/lib/projects-list-cache";
import { projectSummaryFromEditorState, upsertProjectSummaryInList } from "@/shared/lib/projects-list-view";
import { queryKeys } from "@/shared/lib/query-keys";

export function syncAuthUserProjectsList(queryClient: QueryClient, userId: string, summary: ProjectSummary): void {
  queryClient.setQueryData<ProjectSummary[]>(queryKeys.projects(userId), (current) => {
    const next = upsertProjectSummaryInList(current ?? readCachedProjectsList(userId) ?? [], summary);

    writeCachedProjectsList(userId, next);

    return next;
  });
}

export function syncAuthUserProjectsListFromEditor(
  queryClient: QueryClient,
  userId: string,
  project: EditorProject,
): void {
  syncAuthUserProjectsList(queryClient, userId, projectSummaryFromEditorState(project));
}
