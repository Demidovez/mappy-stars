import { useCallback, useEffect } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { Button, Card, CardContent } from "@/shared/ui";
import { DocumentTitle } from "@/shared/ui/DocumentTitle";
import { EditorShell } from "@/widgets/editor/EditorShell";
import { EditorSkeleton } from "@/widgets/editor/EditorSkeleton";

import { useEditorStateQuery } from "./useEditorStateQuery";

function editorScopeKey(sessionUserId: string | undefined, guestAccessToken: null | string): string {
  if (sessionUserId) {
    return sessionUserId;
  }

  return `guest:${guestAccessToken ?? ""}`;
}

type ProjectEditorLoadedProps = {
  /** Non-null only when editing as a guest (no session). */
  guestAccessToken: null | string;
  projectId: string;
};

export const ProjectEditorLoaded = ({ projectId, guestAccessToken }: ProjectEditorLoadedProps) => {
  const { session } = useAuth();
  const isAuthenticated = session !== null;
  const scopeKey = editorScopeKey(session?.user.id, guestAccessToken);

  const editorQuery = useEditorStateQuery({
    guestAccessToken,
    isAuthenticated,
    projectId,
    scopeKey,
  });

  const { refetch } = editorQuery;
  const project: EditorProject | null = editorQuery.data ?? null;
  const isLoading = editorQuery.isPending;
  const error = editorQuery.isError ? resolveApiErrorMessage(editorQuery.error, "Could not load the project") : null;

  const handleRetryLoad = useCallback(() => {
    void refetch();
  }, [refetch]);

  useEffect(() => {
    if (editorQuery.isError) {
      console.error("ProjectEditorPage: Failed to load project", editorQuery.error);
    }
  }, [editorQuery.error, editorQuery.isError]);

  useEffect(() => {
    if (!project) {
      return;
    }

    try {
      window.sessionStorage.setItem(LAST_EDITOR_PROJECT_ID_KEY, project.id);
    } catch {
      // ignore quota / private mode
    }
  }, [project]);

  if (isLoading) {
    return (
      <>
        <DocumentTitle title="Loading..." />
        <EditorSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <DocumentTitle title="Could not load the project" />
        <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
          <Card className="w-full max-w-md rounded-[50px] border-0 shadow-none ring-0">
            <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
              <p className="text-lg text-muted-foreground">{error}</p>
              <Button onClick={handleRetryLoad} variant="outline">
                Try again
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (!project) {
    return (
      <>
        <DocumentTitle title="Nothing is selected" />
        <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
          <p className="text-muted-foreground">Nothing is selected</p>
        </div>
      </>
    );
  }

  return <EditorShell guestToken={session ? null : guestAccessToken} initialProject={project} />;
};
