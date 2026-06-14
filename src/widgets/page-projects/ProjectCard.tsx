import { Copy, EllipsisVerticalIcon, FileText, PencilLine, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { type ProjectSummary } from "@/shared/api";
import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

type ProjectCardProps = {
  deleteLabel: string;
  deleteSaving: boolean;
  duplicateLabel: string;
  duplicatingProjectId: null | string;
  editDescriptionLabel: string;
  editorLabel: string;
  lastSavedLabel: string;
  layerCountUnit: string;
  menuAriaLabel: string;
  project: ProjectSummary;
  renameLabel: string;
  onDelete: (project: ProjectSummary) => void;
  onDuplicate: (project: ProjectSummary) => void;
  onEditDescription: (project: ProjectSummary) => void;
  onRename: (project: ProjectSummary) => void;
};

export const ProjectCard = ({
  project,
  duplicatingProjectId,
  deleteSaving,
  onDuplicate,
  onRename,
  onEditDescription,
  onDelete,
  layerCountUnit,
  lastSavedLabel,
  duplicateLabel,
  renameLabel,
  editDescriptionLabel,
  deleteLabel,
  editorLabel,
  menuAriaLabel,
}: ProjectCardProps) => {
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

  return (
    <Card className="transition-colors hover:border-primary/40 hover:shadow-md">
      <CardHeader className="space-y-4 pb-4">
        <div className="flex items-start gap-2">
          <Link
            className="min-w-0 flex-1 space-y-1 rounded-md outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
            href={`/projects/${project.id}`}
            onClick={handleOpenEditor}
          >
            <CardTitle>{project.name}</CardTitle>
            {project.description ? (
              <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
            ) : null}
            <CardDescription>
              {lastSavedLabel}: {new Date(project.updatedAt).toLocaleDateString()}
            </CardDescription>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button aria-label={menuAriaLabel} className="size-9 shrink-0" size="icon" type="button" variant="ghost">
                <EllipsisVerticalIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem disabled={duplicatingProjectId !== null || deleteSaving} onSelect={handleDuplicate}>
                <Copy aria-hidden className="size-4" />
                {duplicateLabel}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={deleteSaving} onSelect={handleRename}>
                <PencilLine aria-hidden className="size-4" />
                {renameLabel}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={deleteSaving} onSelect={handleEditDescription}>
                <FileText aria-hidden className="size-4" />
                {editDescriptionLabel}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={duplicatingProjectId !== null || deleteSaving}
                onSelect={handleDelete}
                variant="destructive"
              >
                <Trash2 aria-hidden className="size-4" />
                {deleteLabel}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="secondary">
            {project.elementCount} {layerCountUnit}
          </Badge>
          <Button asChild size="sm" variant="ghost">
            <Link href={`/projects/${project.id}`} onClick={handleOpenEditor}>
              {editorLabel}
            </Link>
          </Button>
        </div>
      </CardHeader>
    </Card>
  );
};
