"use client";

import { ArrowLeftIcon, Copy, EllipsisVerticalIcon, FileText, PencilLine, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  Alert,
  AlertDescription,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

type ElementTreeHeaderProps = {
  canDuplicateProject: boolean;
  deleteProjectSaving: boolean;
  descriptionText: string;
  duplicateProjectPending: boolean;
  error: null | string;
  feedback: null | string;
  hasDescription: boolean;
  isAuthenticated: boolean;
  projectName: string;
  onDuplicateProjectSelect: () => void;
  onOpenDeleteProjectSelect: () => void;
  onOpenDescriptionSelect: () => void;
  onOpenRenameProjectSelect: () => void;
  t: (key: string) => string;
};

export const ElementTreeHeader = ({
  projectName,
  descriptionText,
  hasDescription,
  isAuthenticated,
  feedback,
  error,
  canDuplicateProject,
  duplicateProjectPending,
  deleteProjectSaving,
  onDuplicateProjectSelect,
  onOpenRenameProjectSelect,
  onOpenDescriptionSelect,
  onOpenDeleteProjectSelect,
  t,
}: ElementTreeHeaderProps) => {
  const handleNavProjects = useCallback(() => {
    trackUmamiEvent("nav_projects");
  }, []);

  const handleDuplicateProject = useCallback(() => {
    trackUmamiEvent("project_duplicate", { source: "editor" });
    onDuplicateProjectSelect();
  }, [onDuplicateProjectSelect]);

  const handleOpenDeleteProject = useCallback(() => {
    trackUmamiEvent("project_delete_confirm", { source: "editor" });
    onOpenDeleteProjectSelect();
  }, [onOpenDeleteProjectSelect]);

  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-2.5">
      <div className={cn("flex min-w-0 gap-2", hasDescription ? "items-start" : "min-h-11 items-center")}>
        <Button asChild className={cn("size-8 shrink-0", hasDescription ? "mt-0.5" : null)} size="icon" variant="ghost">
          <Link aria-label={t("backToProjects")} href="/projects" onClick={handleNavProjects}>
            <ArrowLeftIcon className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <h1 className="truncate text-base font-semibold leading-tight tracking-tight">{projectName}</h1>
          {hasDescription ? (
            <p className="line-clamp-3 text-xs leading-snug text-muted-foreground whitespace-pre-wrap wrap-break-word">
              {descriptionText}
            </p>
          ) : null}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={t("projectMenuAriaLabel")}
              className={cn("size-8 shrink-0", hasDescription ? "mt-0.5" : null)}
              disabled={!isAuthenticated}
              size="icon"
              type="button"
              variant="ghost"
            >
              <EllipsisVerticalIcon aria-hidden className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuItem
              disabled={!isAuthenticated || !canDuplicateProject || duplicateProjectPending || deleteProjectSaving}
              onSelect={handleDuplicateProject}
            >
              <Copy aria-hidden className="size-4" />
              {t("duplicateProject")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!isAuthenticated || deleteProjectSaving} onSelect={onOpenRenameProjectSelect}>
              <PencilLine aria-hidden className="size-4" />
              {t("renameProject")}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!isAuthenticated || deleteProjectSaving} onSelect={onOpenDescriptionSelect}>
              <FileText aria-hidden className="size-4" />
              {t("editProjectDescription")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={!isAuthenticated || deleteProjectSaving}
              onSelect={handleOpenDeleteProject}
              variant="destructive"
            >
              <Trash2 aria-hidden className="size-4" />
              {t("deleteProject")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {feedback ? (
        <Alert className="border-emerald-500/40 bg-emerald-500/5 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <AlertDescription>{feedback}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};
