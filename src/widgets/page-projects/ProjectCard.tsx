import { EllipsisVerticalIcon, Loader2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { type ProjectSummary } from "@/shared/api";
import { formatCoordinatesInline } from "@/shared/lib/format-coordinates";
import { formatStarMapDisplayDate } from "@/shared/lib/format-star-map-display";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

import {
  PROJECT_CARD_ARTICLE_CLASS,
  PROJECT_CARD_LAST_SAVED_LINE_CLASS,
  PROJECT_CARD_STAR_MAP_LINE_CLASS,
  ProjectCardContentLayout,
  ProjectCardTitle,
} from "./project-card-layout";
import { PROJECT_CARD_PREVIEW_FRAME_CLASS } from "./project-card-preview-frame";
import { PROJECT_CARD_MENU_PANEL_CLASS, ProjectCardActionsMenu } from "./ProjectCardActionsMenu";

const PROJECT_CARD_PREVIEW_PLACEHOLDER_SRC = "/examples/example-1.png";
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
  /** Preload preview when the card is likely above the fold (LCP). */
  priority?: boolean;
  onDelete: (project: ProjectSummary) => void;
  onDuplicate: (project: ProjectSummary) => void;
  onRename: (project: ProjectSummary) => void;
};

export const ProjectCard = ({
  className,
  project,
  priority = false,
  duplicatingProjectId,
  deleteSaving,
  onDuplicate,
  onRename,
  onDelete,
  lastSavedLabel,
  duplicateLabel,
  renameLabel,
  deleteLabel,
  menuAriaLabel,
}: ProjectCardProps) => {
  const { locale } = useLocale();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [contextMenuOpen, setContextMenuOpen] = useState(false);
  const isMenuActive = dropdownOpen || contextMenuOpen;

  const starMapDateLabel = useMemo(() => {
    if (!project.starMapDate) {
      return null;
    }

    return formatStarMapDisplayDate(project.starMapDate, locale);
  }, [locale, project.starMapDate]);

  const starMapLocationLabel = useMemo(() => {
    if (project.starMapLat === null || project.starMapLon === null) {
      return null;
    }

    return formatCoordinatesInline(project.starMapLat, project.starMapLon);
  }, [project.starMapLat, project.starMapLon]);

  const lastSavedDateLabel = useMemo(
    () => new Date(project.updatedAt).toLocaleDateString(locale === "ru" ? "ru-RU" : "en-US"),
    [locale, project.updatedAt],
  );

  const previewAspectRatio = useMemo(() => {
    if (project.posterWidth <= 0 || project.posterHeight <= 0) {
      return "3 / 4";
    }

    return `${project.posterWidth} / ${project.posterHeight}`;
  }, [project.posterHeight, project.posterWidth]);

  const handleDuplicate = useCallback(() => {
    onDuplicate(project);
  }, [onDuplicate, project]);

  const handleRename = useCallback(() => {
    onRename(project);
  }, [onRename, project]);

  const handleDelete = useCallback(() => {
    onDelete(project);
  }, [onDelete, project]);

  const handleOpenEditor = useCallback(() => {
    trackUmamiEvent("project_open", { project_id: project.id });
  }, [project.id]);

  const handleMenuPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
  }, []);

  const projectHref = `/projects/${project.id}`;
  const isDuplicating = duplicatingProjectId === project.id;

  const actionsMenuProps = {
    deleteLabel,
    deleteSaving,
    duplicateLabel,
    duplicatingProjectId,
    renameLabel,
    onDelete: handleDelete,
    onDuplicate: handleDuplicate,
    onRename: handleRename,
  };

  return (
    <ContextMenu onOpenChange={setContextMenuOpen}>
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
              <DropdownMenu onOpenChange={setDropdownOpen}>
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
                  <ProjectCardActionsMenu {...actionsMenuProps} MenuItem={DropdownMenuItem} />
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <ProjectCardContentLayout
            metadata={
              <>
                {starMapDateLabel || starMapLocationLabel ? (
                  <p className={PROJECT_CARD_STAR_MAP_LINE_CLASS}>
                    {starMapDateLabel}
                    {starMapLocationLabel ? (
                      <span className="text-xs font-normal leading-4 opacity-80"> ({starMapLocationLabel})</span>
                    ) : null}
                  </p>
                ) : (
                  <span aria-hidden className="block min-h-5" />
                )}
                <p className={PROJECT_CARD_LAST_SAVED_LINE_CLASS}>
                  {lastSavedLabel}: {lastSavedDateLabel}
                </p>
              </>
            }
            preview={
              <div className={PROJECT_CARD_PREVIEW_FRAME_CLASS} style={{ aspectRatio: previewAspectRatio }}>
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  // Shared static placeholder: every card uses the same src, and Next.js dev LCP
                  // tracking keeps one entry per optimized URL — a later lazy card overwrites eager.
                  loading="eager"
                  priority={priority}
                  sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  src={PROJECT_CARD_PREVIEW_PLACEHOLDER_SRC}
                />
              </div>
            }
            title={<ProjectCardTitle>{project.name}</ProjectCardTitle>}
          />
        </article>
      </ContextMenuTrigger>

      <ContextMenuContent
        className={PROJECT_CARD_MENU_PANEL_CLASS}
        collisionPadding={PROJECT_CARD_MENU_COLLISION_PADDING}
      >
        <ProjectCardActionsMenu {...actionsMenuProps} MenuItem={ContextMenuItem} />
      </ContextMenuContent>
    </ContextMenu>
  );
};
