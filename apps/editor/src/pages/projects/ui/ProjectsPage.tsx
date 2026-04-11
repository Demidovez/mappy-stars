import { Button, Badge } from "@mappy-stars/ui";
import { useEffect, useState } from "react";

import { useAuth } from "@/entities/user/auth";
import { listProjects, ProjectSummary } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";

export function ProjectsPage() {
  const { session } = useAuth();
  const { t } = useLocale();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (session?.accessToken) {
      listProjects(session.accessToken)
        .then(setProjects)
        .finally(() => setIsLoading(false));
    }
  }, [session]);

  if (isLoading) return <div>{t("loading")}</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">{t("projects")}</h1>
        <Button>{t("createProject")}</Button>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed">
          <p className="text-slate-500 mb-4">{t("emptyProjects")}</p>
          <Button variant="outline">{t("createFirstProject")}</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="p-4 bg-white border rounded-xl shadow-sm flex justify-between items-center hover:border-slate-300 transition-colors"
            >
              <div>
                <h3 className="font-semibold text-lg">{project.name}</h3>
                <p className="text-sm text-slate-500">
                  {t("lastSaved")}:{" "}
                  {new Date(project.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary">
                  {project.elementCount} {t("layers")}
                </Badge>
                <Button variant="ghost" size="sm">
                  {t("editor")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
