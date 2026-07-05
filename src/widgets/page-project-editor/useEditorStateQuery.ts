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
    queryFn: () => fetchProjectEditorState(isAuthenticated, projectId, guestAccessToken),
    queryKey: queryKeys.editorState(projectId, scopeKey),
    retry: 1,
  });
}
