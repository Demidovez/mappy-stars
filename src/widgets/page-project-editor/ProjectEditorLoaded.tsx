import { useEffect } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { Alert, AlertDescription } from "@/shared/ui";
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

  const project: EditorProject | null = editorQuery.data ?? null;
  const isLoading = editorQuery.isPending;
  const error = editorQuery.isError ? resolveApiErrorMessage(editorQuery.error, "Could not load the project") : null;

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
          <Alert className="max-w-md" variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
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
