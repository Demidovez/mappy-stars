import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/lib/query-keys";

import { fetchProjectEditorState } from "./fetch-editor-state";

type UseEditorStateQueryOptions = {
  guestAccessToken: null | string;
  isAuthenticated: boolean;
  projectId: string;
  scopeKey: string;
};

export function useEditorStateQuery({
  guestAccessToken,
  isAuthenticated,
  projectId,
  scopeKey,
}: UseEditorStateQueryOptions) {
  return useQuery({
    queryFn: ({ signal }) => fetchProjectEditorState(isAuthenticated, projectId, guestAccessToken, signal),
    queryKey: queryKeys.editorState(projectId, scopeKey),
    // Retry policy is inherited from the shared query client, which skips retrying
    // non-recoverable 4xx responses (e.g. a missing or unauthorized project).
  });
}
