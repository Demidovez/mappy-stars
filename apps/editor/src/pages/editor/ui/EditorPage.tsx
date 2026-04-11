import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user/auth";
import { getEditorState } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { EditorShell } from "@/widgets/editor";

export function EditorPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { session } = useAuth();
  const { t } = useLocale();
  const [project, setProject] = useState<EditorProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session?.accessToken && projectId) {
      setIsLoading(true);
      getEditorState(session.accessToken, projectId)
        .then(setProject)
        .catch((err) =>
          setError(
            err instanceof Error ? err.message : "Failed to load project",
          ),
        )
        .finally(() => setIsLoading(false));
    }
  }, [session, projectId]);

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
        <p className="text-slate-500">{t("noSelection")}</p>
      </div>
    );
  }

  return <EditorShell initialProject={project} />;
}
