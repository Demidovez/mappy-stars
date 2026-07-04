import { useEffect, useRef, useState } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { Alert, AlertDescription } from "@/shared/ui";
import { DocumentTitle } from "@/shared/ui/DocumentTitle";
import { EditorShell } from "@/widgets/editor/EditorShell";
import { EditorSkeleton } from "@/widgets/editor/EditorSkeleton";

import { fetchProjectEditorState } from "./fetch-editor-state";

type ProjectEditorLoadedProps = {
  /** Non-null only when editing as a guest (no session). */
  guestAccessToken: null | string;
  projectId: string;
};

export const ProjectEditorLoaded = ({ projectId, guestAccessToken }: ProjectEditorLoadedProps) => {
  const { session } = useAuth();
  const isAuthenticated = session !== null;
  const [project, setProject] = useState<EditorProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<null | string>(null);
  const loadedProjectIdRef = useRef<null | string>(null);
  const [prevProjectId, setPrevProjectId] = useState(projectId);

  if (projectId !== prevProjectId) {
    setPrevProjectId(projectId);
    setProject(null);
    setIsLoading(true);
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const isInitialLoad = loadedProjectIdRef.current !== projectId;

      if (isInitialLoad) {
        setIsLoading(true);
      }

      setError(null);

      try {
        const data = await fetchProjectEditorState(isAuthenticated, projectId, guestAccessToken);

        if (!cancelled) {
          setProject(data);
          loadedProjectIdRef.current = projectId;
        }
      } catch (err) {
        if (!cancelled) {
          console.error("ProjectEditorPage: Failed to load project", err);
          setError(resolveApiErrorMessage(err, "Could not load the project"));
        }
      } finally {
        if (!cancelled && isInitialLoad) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [projectId, isAuthenticated, guestAccessToken]);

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
