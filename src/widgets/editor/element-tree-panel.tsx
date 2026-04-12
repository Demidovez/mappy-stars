"use client";

import {
  ArrowLeftIcon,
  EllipsisVerticalIcon,
  FileText,
  PencilLine,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { type EditorElement, type ElementType } from "@/entities/project";
import { updateProject } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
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
  ScrollArea,
  Textarea,
} from "@/shared/ui";

interface ElementTreePanelProps {
  projectId: string;
  accessToken: string | null;
  onProjectMetaPatched: (patch: {
    name?: string;
    description?: string | null;
    updatedAt?: string;
  }) => void;
  projectName: string;
  /** Shown under the title when non-empty after trim */
  projectDescription: string | null;
  feedback: string | null;
  error: string | null;
  elements: EditorElement[];
  selectedElementId: string | null;
  onSelect: (elementId: string | null) => void;
  onAdd: (elementType: ElementType) => void;
  onReorder: (elementId: string, direction: "up" | "down") => void;
  onRemove: (elementId: string) => void;
}

export function ElementTreePanel({
  projectId,
  accessToken,
  onProjectMetaPatched,
  projectName,
  projectDescription,
  feedback,
  error,
  elements,
  selectedElementId,
  onSelect,
  onAdd,
  onReorder,
  onRemove,
}: ElementTreePanelProps) {
  const { t } = useLocale();
  const descriptionText = projectDescription?.trim() ?? "";
  const hasDescription = descriptionText.length > 0;

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);

  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [descriptionSaving, setDescriptionSaving] = useState(false);

  const [projectDialogError, setProjectDialogError] = useState<string | null>(
    null,
  );

  const handleRenameSave = async () => {
    const trimmed = renameName.trim();
    if (!trimmed || !accessToken) {
      return;
    }
    setRenameSaving(true);
    setProjectDialogError(null);
    try {
      const updated = await updateProject(accessToken, projectId, {
        name: trimmed,
      });
      onProjectMetaPatched({
        name: updated.name,
        description: updated.description,
        updatedAt: updated.updatedAt,
      });
      setRenameOpen(false);
    } catch (err) {
      setProjectDialogError(
        err instanceof Error ? err.message : t("projectUpdateFailed"),
      );
    } finally {
      setRenameSaving(false);
    }
  };

  const handleDescriptionSave = async () => {
    if (!accessToken) {
      return;
    }
    setDescriptionSaving(true);
    setProjectDialogError(null);
    try {
      const updated = await updateProject(accessToken, projectId, {
        description: descriptionDraft.trim() || "",
      });
      onProjectMetaPatched({
        name: updated.name,
        description: updated.description,
        updatedAt: updated.updatedAt,
      });
      setDescriptionOpen(false);
    } catch (err) {
      setProjectDialogError(
        err instanceof Error ? err.message : t("projectUpdateFailed"),
      );
    } finally {
      setDescriptionSaving(false);
    }
  };

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col border-r border-border transition-colors bg-card text-card-foreground",
      )}
    >
      <div className="flex shrink-0 flex-col gap-2 border-b border-border px-4 py-2.5">
        <div
          className={cn(
            "flex min-w-0 gap-2",
            hasDescription ? "items-start" : "min-h-11 items-center",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className={cn("size-8 shrink-0", hasDescription ? "mt-0.5" : null)}
            asChild
          >
            <Link href="/projects" aria-label={t("backToProjects")}>
              <ArrowLeftIcon className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <h1 className="truncate text-base font-semibold leading-tight tracking-tight">
              {projectName}
            </h1>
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
                className={cn(
                  "size-8 shrink-0",
                  hasDescription ? "mt-0.5" : null,
                )}
                disabled={!accessToken}
                aria-label={t("projectMenuAriaLabel")}
              >
                <EllipsisVerticalIcon className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem
                disabled={!accessToken}
                onSelect={() => {
                  setRenameName(projectName);
                  setProjectDialogError(null);
                  setRenameOpen(true);
                }}
              >
                <PencilLine aria-hidden />
                {t("renameProject")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!accessToken}
                onSelect={() => {
                  setDescriptionDraft(projectDescription ?? "");
                  setProjectDialogError(null);
                  setDescriptionOpen(true);
                }}
              >
                <FileText aria-hidden />
                {t("editProjectDescription")}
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

      <ScrollArea className="min-h-0 flex-1 overflow-hidden">
        <div className="flex flex-col gap-4 px-4 pt-4 pb-0">
          <div>
            <p className="text-sm text-muted-foreground mb-2">
              {t("layersPanel")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size={"sm"} onClick={() => onAdd("star-map")}>
                {t("addStarMap")}
              </Button>
              <Button
                size={"sm"}
                variant={"outline"}
                onClick={() => onAdd("date")}
              >
                {t("addDate")}
              </Button>
              <Button
                size={"sm"}
                variant={"outline"}
                onClick={() => onAdd("divider")}
              >
                {t("addDivider")}
              </Button>
              <Button
                size={"sm"}
                variant={"outline"}
                onClick={() => onAdd("text")}
              >
                {t("addText")}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {elements.map((element) => (
              <Card
                key={element.id}
                role="button"
                tabIndex={0}
                className={cn(
                  "cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selectedElementId === element.id
                    ? "border-primary/50 bg-muted/60"
                    : "hover:bg-accent/30",
                )}
                onClick={() => onSelect(element.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    onSelect(element.id);
                  }
                }}
              >
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{element.name}</p>
                      <Badge variant="secondary" className="mt-1">
                        {element.type}
                      </Badge>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={(event) => {
                          event.stopPropagation();
                          onReorder(element.id, "up");
                        }}
                      >
                        {t("moveUp")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={(event) => {
                          event.stopPropagation();
                          onReorder(element.id, "down");
                        }}
                      >
                        {t("moveDown")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={(event) => {
                          event.stopPropagation();
                          onRemove(element.id);
                        }}
                      >
                        {t("delete")}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </ScrollArea>

      <Dialog
        open={renameOpen}
        onOpenChange={(open) => {
          if (!open) {
            setRenameOpen(false);
            setProjectDialogError(null);
          }
        }}
      >
        <DialogContent showCloseButton={!renameSaving}>
          <DialogHeader>
            <DialogTitle>{t("renameProject")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="editor-project-rename-input">
              {t("projectName")}
            </Label>
            <Input
              id="editor-project-rename-input"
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
              onClick={() => setRenameOpen(false)}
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
        open={descriptionOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDescriptionOpen(false);
            setProjectDialogError(null);
          }
        }}
      >
        <DialogContent showCloseButton={!descriptionSaving}>
          <DialogHeader>
            <DialogTitle>{t("editProjectDescription")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="editor-project-description-input">
              {t("projectDescription")}
            </Label>
            <Textarea
              id="editor-project-description-input"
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
              onClick={() => setDescriptionOpen(false)}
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
