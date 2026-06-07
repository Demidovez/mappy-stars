"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { claimGuestProject, getEditorState, getGuestEditorState } from "@/shared/api";
import { clearGuestProjectToken, readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { Alert, AlertDescription, Button, Skeleton } from "@/shared/ui";
import { EditorShell } from "@/widgets/editor/EditorShell";

type ProjectEditorLoadedProps = {
  /** Non-null only when editing as a guest (no session). */
  guestAccessToken: null | string;
  projectId: string;
};

/** Loads the editor state for an authenticated user (claiming any guest draft) or a guest viewer. */
async function fetchProjectEditorState(
  hasSession: boolean,
  projectId: string,
  guestAccessToken: null | string,
): Promise<EditorProject> {
  if (hasSession) {
    const storedGuest = readGuestProjectToken(projectId);

    if (storedGuest) {
      try {
        await claimGuestProject(projectId, storedGuest);
      } catch {
        // Claiming is best-effort; the token is cleared either way below.
      }

      clearGuestProjectToken(projectId);
    }

    return getEditorState(projectId);
  }

  if (!guestAccessToken) {
    throw new Error("Missing guest access");
  }

  return getGuestEditorState(projectId, guestAccessToken);
}

const ProjectEditorLoaded = ({ projectId, guestAccessToken }: ProjectEditorLoadedProps) => {
  const { t } = useLocale();
  const { session } = useAuth();
  const [project, setProject] = useState<EditorProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<null | string>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await fetchProjectEditorState(session !== null, projectId, guestAccessToken);

        if (!cancelled) {
          setProject(data);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("ProjectEditorPage: Failed to load project", err);
          setError(err instanceof Error ? err.message : "Failed to load project");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [projectId, session, guestAccessToken]);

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
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <Alert className="max-w-md" variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  return <EditorShell guestToken={session ? null : guestAccessToken} initialProject={project} />;
};

export default function ProjectEditorPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const { session, isLoading: authLoading } = useAuth();
  const { t } = useLocale();
  const [guestTokenResolved, setGuestTokenResolved] = useState(false);
  const [guestToken, setGuestToken] = useState<null | string>(null);

  useLayoutEffect(() => {
    if (!projectId) {
      return;
    }

    if (session) {
      queueMicrotask(() => {
        setGuestToken(null);
        setGuestTokenResolved(true);
      });

      return;
    }

    queueMicrotask(() => {
      setGuestToken(readGuestProjectToken(projectId));
      setGuestTokenResolved(true);
    });
  }, [projectId, session]);

  const handleGoToAuth = useCallback(() => {
    const target = `/projects/${projectId}`;

    router.push(`/auth?redirect=${encodeURIComponent(target)}`);
  }, [router, projectId]);

  if (!projectId) {
    return (
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  if (authLoading || !guestTokenResolved) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
    );
  }

  if (!session && !guestToken) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="max-w-md text-muted-foreground">{t("guestProjectAuthRequired")}</p>
        <Button onClick={handleGoToAuth}>{t("auth")}</Button>
      </div>
    );
  }

  return (
    <ProjectEditorLoaded
      guestAccessToken={guestToken}
      key={`${projectId}-${session?.user.id ?? "guest"}`}
      projectId={projectId}
    />
  );
}
