"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { getEditorState } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { Alert, AlertDescription, Button, Skeleton } from "@/shared/ui";
import { EditorShell } from "@/widgets/editor";

type ProjectEditorLoadedProps = {
  accessToken: string;
  projectId: string;
};

function ProjectEditorLoaded({
  accessToken,
  projectId,
}: ProjectEditorLoadedProps) {
  const { t } = useLocale();
  const [project, setProject] = useState<EditorProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getEditorState(accessToken, projectId)
      .then((data) => {
        if (!cancelled) {
          setProject(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("ProjectEditorPage: Failed to load project", err);
          setError(
            err instanceof Error ? err.message : "Failed to load project",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, projectId]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  return <EditorShell initialProject={project} />;
}

export default function ProjectEditorPage() {
  const params = useParams();
  const router = useRouter();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : undefined;
  const { session, isLoading: authLoading } = useAuth();
  const { t } = useLocale();

  if (!projectId) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
    );
  }

  if (!session?.accessToken) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="max-w-md text-muted-foreground">{t("authHint")}</p>
        <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
      </div>
    );
  }

  return (
    <ProjectEditorLoaded
      key={`${projectId}-${session.accessToken}`}
      accessToken={session.accessToken}
      projectId={projectId}
    />
  );
}
