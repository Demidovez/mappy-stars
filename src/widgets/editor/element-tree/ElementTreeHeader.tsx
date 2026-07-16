"use client";

import { ArrowLeftIcon, Copy, LayoutTemplate, PencilLine, Settings2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";

import { saveEditorBeforeNavigation } from "@/shared/lib/editor-navigation-save";
import { markProjectsBackToEditor } from "@/shared/lib/projects-back-to-editor";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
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
  projectId: string;
  projectName: string;
  showTemplateAction?: boolean;
  templateLabel?: string;
  touchFriendly?: boolean;
  onDuplicateProjectSelect: () => void;
  onOpenDeleteProjectSelect: () => void;
  onOpenRenameProjectSelect: () => void;
  onTemplateSelect?: () => void;
};

export const ElementTreeHeader = ({
  projectId,
  projectName,
  canDuplicateProject,
  duplicateProjectPending,
  deleteProjectSaving,
  onDuplicateProjectSelect,
  onOpenRenameProjectSelect,
  onOpenDeleteProjectSelect,
  showTemplateAction = false,
  templateLabel = "Set as Template",
  touchFriendly = false,
  onTemplateSelect,
}: ElementTreeHeaderProps) => {
  const router = useRouter();
  const navigationPendingRef = useRef(false);

  const handleNavProjects = useCallback(async () => {
    if (navigationPendingRef.current) {
      return;
    }

    navigationPendingRef.current = true;

    try {
      await saveEditorBeforeNavigation();
      markProjectsBackToEditor(projectId);
      trackUmamiEvent("nav_projects");
      router.push("/projects");
    } catch {
      // The editor save surfaces its own retry toast; keep the current page open.
    } finally {
      navigationPendingRef.current = false;
    }
  }, [projectId, router]);

  const handleNavProjectsClick = useCallback(() => {
    void handleNavProjects();
  }, [handleNavProjects]);

  const handleDuplicateProject = useCallback(() => {
    trackUmamiEvent("project_duplicate", { source: "editor" });
    onDuplicateProjectSelect();
  }, [onDuplicateProjectSelect]);

  const handleOpenDeleteProject = useCallback(() => {
    trackUmamiEvent("project_delete_confirm", { source: "editor" });
    onOpenDeleteProjectSelect();
  }, [onOpenDeleteProjectSelect]);

  const handleOpenRenameProject = useCallback(() => {
    onOpenRenameProjectSelect();
  }, [onOpenRenameProjectSelect]);

  const handleTemplateSelect = useCallback(() => {
    onTemplateSelect?.();
  }, [onTemplateSelect]);

  const isDuplicateProjectDisabled = !canDuplicateProject || duplicateProjectPending || deleteProjectSaving;
  const iconButtonClassName = touchFriendly ? "size-9" : "size-7";

  return (
    <div className={cn("flex min-w-0 items-center gap-1.5 py-1.5 pl-1.5", touchFriendly ? "pr-1.5" : "pr-3")}>
      <Button
        aria-label="Back to projects"
        className={cn(
          "-ml-0.5 shrink-0 rounded-full bg-transparent text-[#00373e] hover:bg-[#00373e]/7 active:translate-y-0 active:bg-[#00373e]/10 focus-visible:border-transparent focus-visible:ring-0 dark:text-foreground dark:hover:bg-foreground/10 dark:active:bg-foreground/15",
          iconButtonClassName,
        )}
        onClick={handleNavProjectsClick}
        size="icon"
        type="button"
        variant="ghost"
      >
        <ArrowLeftIcon className="size-4" strokeWidth={2.5} />
      </Button>
      <h1 className="min-w-0 flex-1 text-lg font-semibold leading-tight tracking-tight">
        <span className="block truncate select-none" title={projectName}>
          {projectName}
        </span>
      </h1>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label="Project menu"
            className={cn(
              "shrink-0 rounded-lg text-[#00373e] active:translate-y-0 focus-visible:border-transparent focus-visible:ring-0 dark:text-foreground",
              iconButtonClassName,
            )}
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
            disabled={isDuplicateProjectDisabled}
            onSelect={handleDuplicateProject}
          >
            <Copy aria-hidden className="size-4" />
            Duplicate project
          </DropdownMenuItem>
          <DropdownMenuItem
            className={APP_DROPDOWN_MENU_ITEM_CLASS}
            disabled={deleteProjectSaving}
            onSelect={handleOpenRenameProject}
          >
            <PencilLine aria-hidden className="size-4" />
            Rename
          </DropdownMenuItem>
          {showTemplateAction && onTemplateSelect ? (
            <DropdownMenuItem
              className={APP_DROPDOWN_MENU_ITEM_CLASS}
              disabled={deleteProjectSaving}
              onSelect={handleTemplateSelect}
            >
              <LayoutTemplate aria-hidden className="size-4" />
              {templateLabel}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS}
            disabled={deleteProjectSaving}
            onSelect={handleOpenDeleteProject}
            variant="destructive"
          >
            <Trash2 aria-hidden className="size-4" />
            Delete project
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
