"use client";

import { ArrowLeftIcon, Copy, EllipsisVerticalIcon, FileText, PencilLine, Trash2 } from "lucide-react";
import Link from "next/link";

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
  projectName: string;
  descriptionText: string;
  hasDescription: boolean;
  isAuthenticated: boolean;
  feedback: string | null;
  error: string | null;
  canDuplicateProject: boolean;
  duplicateProjectPending: boolean;
  deleteProjectSaving: boolean;
  onDuplicateProjectSelect: () => void;
  onOpenRenameProjectSelect: () => void;
  onOpenDescriptionSelect: () => void;
  onOpenDeleteProjectSelect: () => void;
  t: (key: string) => string;
};

export function ElementTreeHeader({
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
}: ElementTreeHeaderProps) {
  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-2.5">
      <div className={cn("flex min-w-0 gap-2", hasDescription ? "items-start" : "min-h-11 items-center")}>
        <Button variant="ghost" size="icon" className={cn("size-8 shrink-0", hasDescription ? "mt-0.5" : null)} asChild>
          <Link href="/projects" aria-label={t("backToProjects")}>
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
              type="button"
              variant="ghost"
              size="icon"
              className={cn("size-8 shrink-0", hasDescription ? "mt-0.5" : null)}
              disabled={!isAuthenticated}
              aria-label={t("projectMenuAriaLabel")}
            >
              <EllipsisVerticalIcon className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuItem
              disabled={!isAuthenticated || !canDuplicateProject || duplicateProjectPending || deleteProjectSaving}
              onSelect={onDuplicateProjectSelect}
            >
              <Copy className="size-4" aria-hidden />
              {t("duplicateProject")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!isAuthenticated || deleteProjectSaving} onSelect={onOpenRenameProjectSelect}>
              <PencilLine className="size-4" aria-hidden />
              {t("renameProject")}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!isAuthenticated || deleteProjectSaving} onSelect={onOpenDescriptionSelect}>
              <FileText className="size-4" aria-hidden />
              {t("editProjectDescription")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={!isAuthenticated || deleteProjectSaving}
              onSelect={onOpenDeleteProjectSelect}
            >
              <Trash2 className="size-4" aria-hidden />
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
}
