"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { listProjects, type ProjectSummary } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from "@/shared/ui";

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

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-8 p-6">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t("projects")}</h1>
        <Button>{t("createProject")}</Button>
      </div>

      {projects.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="text-muted-foreground">{t("emptyProjects")}</p>
            <Button variant="outline">{t("createFirstProject")}</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="transition-colors hover:border-primary/40 hover:shadow-md">
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0 pb-4">
                  <div className="space-y-1">
                    <CardTitle>{project.name}</CardTitle>
                    <CardDescription>
                      {t("lastSaved")}:{" "}
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge variant="secondary">
                      {project.elementCount} {t("layerCountUnit")}
                    </Badge>
                    <Button variant="ghost" size="sm">
                      {t("editor")}
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
