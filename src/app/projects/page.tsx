"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { listProjects, updateProject, type ProjectSummary } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Label,
  Skeleton,
  Textarea,
} from "@/shared/ui";

export default function ProjectsListPage() {
  const router = useRouter();
  const { session, isLoading: authLoading } = useAuth();
  const { t } = useLocale();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [renameTarget, setRenameTarget] = useState<ProjectSummary | null>(null);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);

  const [descriptionTarget, setDescriptionTarget] =
    useState<ProjectSummary | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [descriptionSaving, setDescriptionSaving] = useState(false);

  const [projectDialogError, setProjectDialogError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!session?.accessToken) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    listProjects(session.accessToken)
      .then((data) => {
        if (!cancelled) {
          setProjects(data);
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
  }, [session]);

  useEffect(() => {
    if (renameTarget) {
      setRenameName(renameTarget.name);
      setProjectDialogError(null);
    }
  }, [renameTarget]);

  useEffect(() => {
    if (descriptionTarget) {
      setDescriptionDraft(descriptionTarget.description ?? "");
      setProjectDialogError(null);
    }
  }, [descriptionTarget]);

  const handleRenameSave = async () => {
    if (!session?.accessToken || !renameTarget) {
      return;
    }
    const trimmed = renameName.trim();
    if (!trimmed) {
      return;
    }
    setRenameSaving(true);
    setProjectDialogError(null);
    try {
      const updated = await updateProject(
        session.accessToken,
        renameTarget.id,
        { name: trimmed },
      );
      setProjects((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p)),
      );
      setRenameTarget(null);
    } catch (err) {
      setProjectDialogError(
        err instanceof Error ? err.message : t("projectUpdateFailed"),
      );
    } finally {
      setRenameSaving(false);
    }
  };

  const handleDescriptionSave = async () => {
    if (!session?.accessToken || !descriptionTarget) {
      return;
    }
    setDescriptionSaving(true);
    setProjectDialogError(null);
    try {
      const updated = await updateProject(
        session.accessToken,
        descriptionTarget.id,
        { description: descriptionDraft.trim() || "" },
      );
      setProjects((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p)),
      );
      setDescriptionTarget(null);
    } catch (err) {
      setProjectDialogError(
        err instanceof Error ? err.message : t("projectUpdateFailed"),
      );
    } finally {
      setDescriptionSaving(false);
    }
  };

  if (authLoading || isLoading) {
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

  if (!session?.accessToken) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
        <p className="text-muted-foreground">{t("authHint")}</p>
        <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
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
            <Card
              key={project.id}
              className="transition-colors hover:border-primary/40 hover:shadow-md"
            >
              <CardHeader className="space-y-4 pb-4">
                <div className="flex items-start gap-2">
                  <Link
                    href={`/projects/${project.id}`}
                    className="min-w-0 flex-1 space-y-1 rounded-md outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <CardTitle>{project.name}</CardTitle>
                    {project.description ? (
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {project.description}
                      </p>
                    ) : null}
                    <CardDescription>
                      {t("lastSaved")}:{" "}
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </CardDescription>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0"
                        aria-label={t("projectMenuAriaLabel")}
                      >
                        <EllipsisVerticalIcon className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-48">
                      <DropdownMenuItem
                        onSelect={() => setRenameTarget(project)}
                      >
                        {t("renameProject")}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setDescriptionTarget(project)}
                      >
                        {t("editProjectDescription")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge variant="secondary">
                    {project.elementCount} {t("layerCountUnit")}
                  </Badge>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/projects/${project.id}`}>{t("editor")}</Link>
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRenameTarget(null);
            setProjectDialogError(null);
          }
        }}
      >
        <DialogContent showCloseButton={!renameSaving}>
          <DialogHeader>
            <DialogTitle>{t("renameProject")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="project-rename-input">{t("projectName")}</Label>
            <Input
              id="project-rename-input"
              value={renameName}
              onChange={(event) => setRenameName(event.target.value)}
              maxLength={120}
              disabled={renameSaving}
            />
          </div>
          {projectDialogError ? (
            <p className="text-sm text-destructive">{projectDialogError}</p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={renameSaving}
              onClick={() => setRenameTarget(null)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!renameName.trim() || renameSaving}
              onClick={() => void handleRenameSave()}
            >
              {renameSaving ? "…" : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={descriptionTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDescriptionTarget(null);
            setProjectDialogError(null);
          }
        }}
      >
        <DialogContent showCloseButton={!descriptionSaving}>
          <DialogHeader>
            <DialogTitle>{t("editProjectDescription")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="project-description-input">
              {t("projectDescription")}
            </Label>
            <Textarea
              id="project-description-input"
              rows={4}
              value={descriptionDraft}
              onChange={(event) => setDescriptionDraft(event.target.value)}
              maxLength={300}
              disabled={descriptionSaving}
            />
          </div>
          {projectDialogError ? (
            <p className="text-sm text-destructive">{projectDialogError}</p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={descriptionSaving}
              onClick={() => setDescriptionTarget(null)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={descriptionSaving}
              onClick={() => void handleDescriptionSave()}
            >
              {descriptionSaving ? "…" : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
