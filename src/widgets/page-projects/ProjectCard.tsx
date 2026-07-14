import { EllipsisVerticalIcon, Loader2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { type ProjectSummary } from "@/shared/api";
import { resolveProjectLastSavedAt } from "@/shared/lib/project-last-saved-at";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Skeleton,
} from "@/shared/ui";

import {
  PROJECT_CARD_ARTICLE_CLASS,
  PROJECT_CARD_LAST_SAVED_LINE_CLASS,
  PROJECT_CARD_STAR_MAP_LINE_CLASS,
  ProjectCardContentLayout,
  ProjectCardTitle,
} from "./project-card-layout";
import { getProjectCardPreviewAspectRatio } from "./project-card-preview-frame";
import { resolveProjectCardPreviewState } from "./project-card-preview-state";
import { getProjectCardStarMapLine } from "./project-card-star-map-line";
import { PROJECT_CARD_MENU_PANEL_CLASS, ProjectCardActionsMenu } from "./ProjectCardActionsMenu";
import { ProjectCardPreviewFrame } from "./ProjectCardPreviewFrame";
import { ProjectCardPreviewPlaceholder } from "./ProjectCardPreviewPlaceholder";

const PROJECT_CARD_MENU_COLLISION_PADDING = 16;

const PROJECT_CARD_HOVER_INTERACTION_CLASS =
  "transition-[transform_0.5s_cubic-bezier(0.16,1,0.3,1),box-shadow_0.4s_cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_10px_28px_-14px_rgba(0,55,62,0.14)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-none";

const PROJECT_CARD_ELEVATED_CLASS =
  "-translate-y-1 shadow-[0_10px_28px_-14px_rgba(0,55,62,0.14)] motion-reduce:translate-y-0 motion-reduce:shadow-none";

type ProjectCardProps = {
  deleteLabel: string;
  deleteSaving: boolean;
  duplicateLabel: string;
  duplicatingProjectId: null | string;
  lastSavedLabel: string;
  menuAriaLabel: string;
  project: ProjectSummary;
  renameLabel: string;
  className?: string;
  previewFailed?: boolean;
  previewLoading?: boolean;
  previewUrl?: string;
  /** Preload preview when the card is likely above the fold (LCP). */
  priority?: boolean;
  showTemplateAction?: boolean;
  templateLabel?: string;
  onDelete: (project: ProjectSummary) => void;
  onDuplicate: (project: ProjectSummary) => void;
  onRename: (project: ProjectSummary) => void;
  onTemplate?: (project: ProjectSummary) => void;
};

export const ProjectCard = ({
  className,
  project,
  priority = false,
  previewFailed = false,
  previewLoading = false,
  previewUrl,
  duplicatingProjectId,
  deleteSaving,
  onDuplicate,
  onRename,
  onDelete,
  onTemplate,
  showTemplateAction = false,
  templateLabel,
  lastSavedLabel,
  duplicateLabel,
  renameLabel,
  deleteLabel,
  menuAriaLabel,
}: ProjectCardProps) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [contextMenuOpen, setContextMenuOpen] = useState(false);
  const isMenuActive = dropdownOpen || contextMenuOpen;
  const starMapLine = useMemo(() => getProjectCardStarMapLine(project), [project]);

  const lastSavedDateLabel = useMemo(
    () => new Date(resolveProjectLastSavedAt(project)).toLocaleDateString("en-US"),
    [project],
  );

  const previewAspectRatio = useMemo(
    () => getProjectCardPreviewAspectRatio(project.width, project.height),
    [project.height, project.width],
  );

  const handleDuplicate = useCallback(() => {
    onDuplicate(project);
  }, [onDuplicate, project]);

  const handleRename = useCallback(() => {
    onRename(project);
  }, [onRename, project]);

  const handleDelete = useCallback(() => {
    onDelete(project);
  }, [onDelete, project]);

  const handleTemplate = useCallback(() => {
    onTemplate?.(project);
  }, [onTemplate, project]);

  const handleOpenEditor = useCallback(() => {
    trackUmamiEvent("project_open", { project_id: project.id });
  }, [project.id]);

  const handleMenuPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
  }, []);

  const projectHref = `/projects/${project.id}`;
  const isDuplicating = duplicatingProjectId === project.id;
  const previewState = resolveProjectCardPreviewState({ previewUrl, previewLoading, previewFailed });

  const actionsMenuProps = {
    deleteLabel,
    deleteSaving,
    duplicateLabel,
    duplicatingProjectId,
    renameLabel,
    showTemplateAction,
    templateLabel,
    onDelete: handleDelete,
    onDuplicate: handleDuplicate,
    onRename: handleRename,
    onTemplate: onTemplate ? handleTemplate : undefined,
  };

  return (
    <ContextMenu modal={false} onOpenChange={setContextMenuOpen}>
      <ContextMenuTrigger asChild>
        <article
          className={cn(
            PROJECT_CARD_ARTICLE_CLASS,
            PROJECT_CARD_HOVER_INTERACTION_CLASS,
            isMenuActive && PROJECT_CARD_ELEVATED_CLASS,
            className,
          )}
        >
          <Link
            aria-label={project.name}
            className="absolute inset-0 z-0 rounded-2xl bg-transparent outline-none hover:bg-transparent focus-visible:ring-2 focus-visible:ring-ring"
            href={projectHref}
            onClick={handleOpenEditor}
          />

          <div className="absolute top-[10px] right-[10px] z-20">
            {isDuplicating ? (
              <div
                aria-busy="true"
                aria-label={duplicateLabel}
                className="flex size-10 items-center justify-center rounded-lg"
              >
                <Loader2Icon
                  aria-hidden
                  className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none"
                />
              </div>
            ) : (
              <DropdownMenu modal={false} onOpenChange={setDropdownOpen}>
                <DropdownMenuTrigger asChild>
                  <Button
                    aria-label={menuAriaLabel}
                    className="size-10 rounded-lg"
                    onPointerDown={handleMenuPointerDown}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <EllipsisVerticalIcon aria-hidden className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className={PROJECT_CARD_MENU_PANEL_CLASS}
                  collisionPadding={PROJECT_CARD_MENU_COLLISION_PADDING}
                  sideOffset={8}
                >
                  <ProjectCardActionsMenu
                    {...actionsMenuProps}
                    MenuItem={DropdownMenuItem}
                    MenuSeparator={DropdownMenuSeparator}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <ProjectCardContentLayout
            metadata={
              <>
                <p
                  className={cn(
                    PROJECT_CARD_STAR_MAP_LINE_CLASS,
                    starMapLine.isFullyUnconfigured && "font-normal text-muted-foreground",
                  )}
                >
                  {starMapLine.primaryLabel}
                  {starMapLine.locationLabel ? (
                    <span className="text-xs font-normal leading-4 opacity-80"> ({starMapLine.locationLabel})</span>
                  ) : null}
                </p>
                <p className={PROJECT_CARD_LAST_SAVED_LINE_CLASS}>
                  {lastSavedLabel}: {lastSavedDateLabel}
                </p>
              </>
            }
            preview={
              <ProjectCardPreviewFrame
                aspectRatio={previewAspectRatio}
                variant={previewState === "skeleton" ? "skeleton" : "content"}
              >
                {previewState === "skeleton" ? (
                  <Skeleton aria-hidden className="absolute inset-0 rounded-none" />
                ) : previewState === "image" && previewUrl ? (
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    loading={priority ? "eager" : "lazy"}
                    priority={priority}
                    sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                    src={previewUrl}
                    unoptimized
                  />
                ) : (
                  <ProjectCardPreviewPlaceholder />
                )}
              </ProjectCardPreviewFrame>
            }
            title={<ProjectCardTitle>{project.name}</ProjectCardTitle>}
          />
        </article>
      </ContextMenuTrigger>

      <ContextMenuContent
        className={PROJECT_CARD_MENU_PANEL_CLASS}
        collisionPadding={PROJECT_CARD_MENU_COLLISION_PADDING}
      >
        <ProjectCardActionsMenu {...actionsMenuProps} MenuItem={ContextMenuItem} MenuSeparator={ContextMenuSeparator} />
      </ContextMenuContent>
    </ContextMenu>
  );
};
