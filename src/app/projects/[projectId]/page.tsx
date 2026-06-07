"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import {
  claimGuestProject,
  getEditorState,
  getGuestEditorState,
} from "@/shared/api";
import {
  clearGuestProjectToken,
  readGuestProjectToken,
} from "@/shared/lib/guest-project-token";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { Alert, AlertDescription, Button, Skeleton } from "@/shared/ui";
import { EditorShell } from "@/widgets/editor";

type ProjectEditorLoadedProps = {
  projectId: string;
  /** Non-null only when editing as a guest (no session). */
  guestAccessToken: string | null;
};

function ProjectEditorLoaded({
  projectId,
  guestAccessToken,
}: ProjectEditorLoadedProps) {
  const { t } = useLocale();
  const { session } = useAuth();
  const [project, setProject] = useState<EditorProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      try {
        if (session) {
          const storedGuest = readGuestProjectToken(projectId);

          if (storedGuest) {
            try {
              await claimGuestProject(projectId, storedGuest);
              clearGuestProjectToken(projectId);
            } catch {
              clearGuestProjectToken(projectId);
            }
          }

          const data = await getEditorState(projectId);

          if (!cancelled) {
            setProject(data);
          }
        } else {
          if (!guestAccessToken) {
            throw new Error("Missing guest access");
          }

          const data = await getGuestEditorState(projectId, guestAccessToken);

          if (!cancelled) {
            setProject(data);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error("ProjectEditorPage: Failed to load project", err);
          setError(
            err instanceof Error ? err.message : "Failed to load project",
          );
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
        <Alert variant="destructive" className="max-w-md">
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

  return (
    <EditorShell
      initialProject={project}
      guestToken={session ? null : guestAccessToken}
    />
  );
}

export default function ProjectEditorPage() {
  const params = useParams();
  const router = useRouter();

  const projectId =
    typeof params?.projectId === "string" ? params.projectId : undefined;

  const { session, isLoading: authLoading } = useAuth();
  const { t } = useLocale();
  const [guestTokenResolved, setGuestTokenResolved] = useState(false);
  const [guestToken, setGuestToken] = useState<string | null>(null);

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
        <p className="max-w-md text-muted-foreground">
          {t("guestProjectAuthRequired")}
        </p>
        <Button
          onClick={() =>
            router.push(
              `/auth?redirect=${encodeURIComponent(`/projects/${projectId}`)}`,
            )
          }
        >
          {t("auth")}
        </Button>
      </div>
    );
  }

  return (
    <ProjectEditorLoaded
      key={`${projectId}-${session?.user.id ?? "guest"}`}
      projectId={projectId}
      guestAccessToken={guestToken}
    />
  );
}
