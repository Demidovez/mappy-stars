"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { listProjects, type ProjectSummary } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { Button, Badge } from "@/shared/ui";

export default function ProjectsListPage() {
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

  if (isLoading) return <div className="p-12 text-center">{t("loading")}</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">{t("projects")}</h1>
        <Button>{t("createProject")}</Button>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-12 bg-muted/50 dark:bg-muted/20 rounded-xl border-2 border-dashed border-border">
          <p className="text-muted-foreground mb-4">{t("emptyProjects")}</p>
          <Button variant="outline">{t("createFirstProject")}</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="p-4 bg-card text-card-foreground border border-border rounded-xl shadow-sm flex justify-between items-center hover:border-foreground/25 transition-colors"
            >
              <div>
                <h3 className="font-semibold text-lg">{project.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("lastSaved")}:{" "}
                  {new Date(project.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="secondary">
                  {project.elementCount} {t("layerCountUnit")}
                </Badge>
                <Button variant="ghost" size="sm">
                  {t("editor")}
                </Button>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
