"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { getEditorState } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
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
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-medium animate-pulse">{t("loading")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-red-600 font-medium">{error}</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  return <EditorShell initialProject={project} />;
}

export default function ProjectEditorPage() {
  const params = useParams();
  const projectId =
    typeof params?.projectId === "string" ? params.projectId : undefined;
  const { session } = useAuth();
  const { t } = useLocale();

  if (!projectId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    );
  }

  if (!session?.accessToken) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-medium animate-pulse">{t("loading")}</p>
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
