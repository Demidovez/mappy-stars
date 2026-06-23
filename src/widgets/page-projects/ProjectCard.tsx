import { EllipsisVerticalIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo } from "react";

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
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

import { PROJECT_CARD_MENU_PANEL_CLASS, ProjectCardActionsMenu } from "./ProjectCardActionsMenu";

const PROJECT_CARD_PREVIEW_PLACEHOLDER_SRC = "/examples/example-1.png";
const PROJECT_CARD_MENU_COLLISION_PADDING = 16;

type ProjectCardProps = {
  deleteLabel: string;
  deleteSaving: boolean;
  duplicateLabel: string;
  duplicatingProjectId: null | string;
  editDescriptionLabel: string;
  lastSavedLabel: string;
  menuAriaLabel: string;
  project: ProjectSummary;
  renameLabel: string;
  className?: string;
  onDelete: (project: ProjectSummary) => void;
  onDuplicate: (project: ProjectSummary) => void;
  onEditDescription: (project: ProjectSummary) => void;
  onRename: (project: ProjectSummary) => void;
};

export const ProjectCard = ({
  className,
  project,
  duplicatingProjectId,
  deleteSaving,
  onDuplicate,
  onRename,
  onEditDescription,
  onDelete,
  lastSavedLabel,
  duplicateLabel,
  renameLabel,
  editDescriptionLabel,
  deleteLabel,
  menuAriaLabel,
}: ProjectCardProps) => {
  const { locale } = useLocale();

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

  const handleEditDescription = useCallback(() => {
    onEditDescription(project);
  }, [onEditDescription, project]);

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

  const actionsMenuProps = {
    deleteLabel,
    deleteSaving,
    duplicateLabel,
    duplicatingProjectId,
    editDescriptionLabel,
    renameLabel,
    onDelete: handleDelete,
    onDuplicate: handleDuplicate,
    onEditDescription: handleEditDescription,
    onRename: handleRename,
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <article
          className={cn(
            "relative rounded-2xl bg-card outline-2 outline-transparent transition-[outline-color] duration-200 ease-out hover:bg-card hover:outline-[#00373e]/40",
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
            <DropdownMenu>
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
          </div>

          <div className="pointer-events-none relative z-1 flex flex-col gap-5 p-8">
            <h2 className="min-w-0 pr-14 font-sans text-base leading-snug font-semibold tracking-tight">
              {project.name}
            </h2>

            <div
              className="relative mx-auto w-[63.75%] overflow-hidden rounded-lg bg-muted/30"
              style={{ aspectRatio: previewAspectRatio }}
            >
              <Image
                alt=""
                className="object-cover"
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                src={PROJECT_CARD_PREVIEW_PLACEHOLDER_SRC}
              />
            </div>

            <div className="space-y-1">
              {starMapDateLabel || starMapLocationLabel ? (
                <p className="text-sm leading-snug font-medium">
                  {starMapDateLabel}
                  {starMapLocationLabel ? (
                    <span className="text-xs font-normal opacity-80"> ({starMapLocationLabel})</span>
                  ) : null}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                {lastSavedLabel}: {lastSavedDateLabel}
              </p>
            </div>
          </div>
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
