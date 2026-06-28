"use client";

import { ArrowLeftIcon, Copy, PencilLine, Settings2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui";
import {
  APP_DROPDOWN_CONTENT_CLASS,
  APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS,
  APP_DROPDOWN_MENU_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

type ElementTreeHeaderProps = {
  canDuplicateProject: boolean;
  deleteProjectSaving: boolean;
  duplicateProjectPending: boolean;
  isAuthenticated: boolean;
  projectName: string;
  onDuplicateProjectSelect: () => void;
  onOpenDeleteProjectSelect: () => void;
  onOpenRenameProjectSelect: () => void;
  t: (key: string) => string;
};

export const ElementTreeHeader = ({
  projectName,
  isAuthenticated,
  canDuplicateProject,
  duplicateProjectPending,
  deleteProjectSaving,
  onDuplicateProjectSelect,
  onOpenRenameProjectSelect,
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
    <div className="flex min-w-0 items-center gap-1.5 py-1.5 pl-1.5 pr-3">
      <Button
        asChild
        className="-ml-0.5 size-7 shrink-0 rounded-full bg-transparent text-[#00373e] hover:bg-[#00373e]/10 active:translate-y-0 active:bg-[#00373e]/15 focus-visible:border-transparent focus-visible:ring-0 dark:text-foreground dark:hover:bg-foreground/10 dark:active:bg-foreground/15"
        size="icon"
        variant="ghost"
      >
        <Link aria-label={t("backToProjects")} href="/projects" onClick={handleNavProjects}>
          <ArrowLeftIcon className="size-4" strokeWidth={2.5} />
        </Link>
      </Button>
      <h1 className="min-w-0 flex-1 text-lg font-semibold leading-tight tracking-tight">
        <span className="block truncate select-none" title={projectName}>
          {projectName}
        </span>
      </h1>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={t("projectMenuAriaLabel")}
            className="size-7 shrink-0 bg-transparent hover:bg-transparent active:translate-y-0 active:bg-transparent aria-expanded:bg-transparent data-[state=open]:bg-transparent focus-visible:border-transparent focus-visible:ring-0 dark:hover:bg-transparent dark:aria-expanded:bg-transparent dark:data-[state=open]:bg-transparent"
            disabled={!isAuthenticated}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Settings2 aria-hidden className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={APP_DROPDOWN_CONTENT_CLASS} sideOffset={8}>
          <DropdownMenuItem
            className={APP_DROPDOWN_MENU_ITEM_CLASS}
            disabled={!isAuthenticated || !canDuplicateProject || duplicateProjectPending || deleteProjectSaving}
            onSelect={handleDuplicateProject}
          >
            <Copy aria-hidden className="size-4" />
            {t("duplicateProject")}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={APP_DROPDOWN_MENU_ITEM_CLASS}
            disabled={!isAuthenticated || deleteProjectSaving}
            onSelect={onOpenRenameProjectSelect}
          >
            <PencilLine aria-hidden className="size-4" />
            {t("renameProject")}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS}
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
  );
};
