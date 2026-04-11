"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/utils";

import { EditorShell } from "@/widgets/editor";
import { getEditorState } from "@/shared/api";
import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { EditorProject } from "@/entities/project";

export default function ProjectEditorPage() {
  const router = useRouter();
  const params = useParams<{ projectId: string }>();
  const { session, isLoading } = useAuth();
  const { t } = useLocale();
  const [project, setProject] = useState<EditorProject | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const projectId = params.projectId;

      if (!session) {
        return;
      }

      try {
        setProject(await getEditorState(session.accessToken, projectId));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Failed to load project");
      }
    };

    if (!isLoading) {
      void load();
    }
  }, [isLoading, params.projectId, session]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-medium animate-pulse">{t("loading")}</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col gap-4 items-center">
          <p className="text-slate-500 dark:text-slate-400">{t("authHint")}</p>
          <button 
            className="text-blue-600 hover:underline font-medium"
            onClick={() => router.push("/auth")}
          >
            {t("auth")}
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-medium animate-pulse">{t("loading")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <EditorShell initialProject={project} />
    </div>
  );
}
