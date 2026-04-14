"use client";

import {
  ArrowDown,
  ArrowLeftIcon,
  ArrowUp,
  Copy,
  EllipsisVerticalIcon,
  Eye,
  EyeOff,
  FileText,
  Layers,
  PencilLine,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { type EditorElement, type ElementType } from "@/entities/project";
import { deleteProject, updateProject } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Label,
  ScrollArea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/shared/ui";

import { LAYER_TYPE_ICONS } from "./layer-type-icons";

const ADD_CANVAS_ELEMENT_TYPES: Array<{
  type: ElementType;
  labelKey:
    | "addStarMap"
    | "addDate"
    | "addDivider"
    | "addText"
    | "addCoordinates"
    | "addCanvasFrame";
}> = [
  { type: "star-map", labelKey: "addStarMap" },
  { type: "date", labelKey: "addDate" },
  { type: "divider", labelKey: "addDivider" },
  { type: "text", labelKey: "addText" },
  { type: "coordinates", labelKey: "addCoordinates" },
  { type: "canvas-frame", labelKey: "addCanvasFrame" },
];

interface ElementTreePanelProps {
  projectId: string;
  isAuthenticated: boolean;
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
  selectedElementIds: readonly string[];
  onSelect: (elementId: string, additive: boolean) => void;
  onAdd: (elementType: ElementType) => void;
  onReorder: (elementId: string, direction: "up" | "down") => void;
  onRemove: (elementId: string) => void;
  onDuplicateLayer: (elementId: string) => void;
  onRenameLayer: (elementId: string, name: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  /** When set after a canvas selection, switches to the Layers tab and scrolls the row into view. */
  revealLayerListRequest?: { elementId: string; requestId: number } | null;
  onRevealLayerListRequestHandled?: () => void;
  onDuplicateProject?: () => Promise<void>;
}

export function ElementTreePanel({
  projectId,
  isAuthenticated,
  onProjectMetaPatched,
  projectName,
  projectDescription,
  feedback,
  error,
  elements,
  selectedElementIds,
  onSelect,
  onAdd,
  onReorder,
  onRemove,
  onDuplicateLayer,
  onRenameLayer,
  onToggleLayerVisibility,
  revealLayerListRequest = null,
  onRevealLayerListRequestHandled,
  onDuplicateProject,
}: ElementTreePanelProps) {
  const router = useRouter();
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

  const [layerRename, setLayerRename] = useState<{
    elementId: string;
    draft: string;
  } | null>(null);

  const [duplicateProjectPending, setDuplicateProjectPending] = useState(false);

  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);
  const [deleteProjectSaving, setDeleteProjectSaving] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState<string | null>(
    null,
  );

  const [panelTab, setPanelTab] = useState<"layers" | "add">("layers");
  const layerRowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const registerLayerRowRef = useCallback(
    (elementId: string, node: HTMLDivElement | null) => {
      if (node) {
        layerRowRefs.current.set(elementId, node);
      } else {
        layerRowRefs.current.delete(elementId);
      }
    },
    [],
  );

  useEffect(() => {
    if (revealLayerListRequest == null) {
      return;
    }
    setPanelTab("layers");
  }, [revealLayerListRequest]);

  useEffect(() => {
    if (
      revealLayerListRequest == null ||
      panelTab !== "layers" ||
      onRevealLayerListRequestHandled == null
    ) {
      return;
    }
    const { elementId } = revealLayerListRequest;
    let aborted = false;
    let finished = false;
    const finish = () => {
      if (finished) {
        return;
      }
      finished = true;
      onRevealLayerListRequestHandled();
    };
    const id1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (aborted) {
          return;
        }
        const node = layerRowRefs.current.get(elementId);
        if (node) {
          node.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
        finish();
      });
    });
    return () => {
      aborted = true;
      window.cancelAnimationFrame(id1);
      if (!finished) {
        finish();
      }
    };
  }, [revealLayerListRequest, panelTab, onRevealLayerListRequestHandled]);

  const handleRenameSave = async () => {
    const trimmed = renameName.trim();
    if (!trimmed || !isAuthenticated) {
      return;
    }
    setRenameSaving(true);
    setProjectDialogError(null);
    try {
      const updated = await updateProject(projectId, {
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
    if (!isAuthenticated) {
      return;
    }
    setDescriptionSaving(true);
    setProjectDialogError(null);
    try {
      const updated = await updateProject(projectId, {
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

  const handleDeleteProjectConfirm = async () => {
    if (!isAuthenticated) {
      return;
    }
    setDeleteProjectSaving(true);
    setDeleteProjectError(null);
    try {
      await deleteProject(projectId);
      setDeleteProjectDialogOpen(false);
      router.push("/projects");
    } catch (err) {
      setDeleteProjectError(
        err instanceof Error ? err.message : t("deleteProjectFailed"),
      );
    } finally {
      setDeleteProjectSaving(false);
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
                disabled={!isAuthenticated}
                aria-label={t("projectMenuAriaLabel")}
              >
                <EllipsisVerticalIcon className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem
                disabled={
                  !isAuthenticated ||
                  !onDuplicateProject ||
                  duplicateProjectPending ||
                  deleteProjectSaving
                }
                onSelect={() => {
                  if (!onDuplicateProject) {
                    return;
                  }
                  void (async () => {
                    setDuplicateProjectPending(true);
                    try {
                      await onDuplicateProject();
                    } finally {
                      setDuplicateProjectPending(false);
                    }
                  })();
                }}
              >
                <Copy className="size-4" aria-hidden />
                {t("duplicateProject")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!isAuthenticated || deleteProjectSaving}
                onSelect={() => {
                  setRenameName(projectName);
                  setProjectDialogError(null);
                  setRenameOpen(true);
                }}
              >
                <PencilLine className="size-4" aria-hidden />
                {t("renameProject")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!isAuthenticated || deleteProjectSaving}
                onSelect={() => {
                  setDescriptionDraft(projectDescription ?? "");
                  setProjectDialogError(null);
                  setDescriptionOpen(true);
                }}
              >
                <FileText className="size-4" aria-hidden />
                {t("editProjectDescription")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!isAuthenticated || deleteProjectSaving}
                onSelect={() => {
                  setDeleteProjectError(null);
                  setDeleteProjectDialogOpen(true);
                }}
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

      <Tabs
        value={panelTab}
        onValueChange={(value) => setPanelTab(value as "layers" | "add")}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div className="shrink-0 px-4 pt-3 pb-1.5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="layers" className="flex-1">
              <Layers className="size-4 shrink-0" aria-hidden />
              {t("layersPanel")}
            </TabsTrigger>
            <TabsTrigger value="add" className="flex-1">
              <Plus className="size-4 shrink-0" aria-hidden />
              {t("editorTabAdd")}
            </TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <TabsContent
            value="layers"
            className="mt-0 px-4 pt-2 pb-4 outline-none"
          >
            <div className="flex flex-col gap-2">
              {elements.map((element) => {
                const LayerTypeIcon = LAYER_TYPE_ICONS[element.type];
                const layerVisible = element.visible !== false;
                return (
                  <div
                    key={element.id}
                    ref={(node) => registerLayerRowRef(element.id, node)}
                    className="min-w-0"
                  >
                    <ContextMenu>
                      <ContextMenuTrigger asChild>
                        <Card
                          className={cn(
                            "flex flex-row items-stretch gap-0 py-0",
                            "transition-colors",
                            selectedElementIds.includes(element.id)
                              ? "border-primary/50 bg-muted/60"
                              : "hover:bg-accent/30",
                            !layerVisible && "opacity-60",
                          )}
                        >
                          <div
                            role="button"
                            tabIndex={0}
                            aria-label={element.name}
                            className={cn(
                              "flex min-w-0 flex-1 cursor-pointer items-center gap-2 p-2.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                            )}
                            onClick={(event) =>
                              onSelect(
                                element.id,
                                event.metaKey || event.ctrlKey,
                              )
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                onSelect(
                                  element.id,
                                  event.metaKey || event.ctrlKey,
                                );
                              }
                            }}
                          >
                            <LayerTypeIcon
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden
                            />
                            <p className="min-w-0 flex-1 truncate text-sm font-medium leading-tight">
                              {element.name}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center pr-1.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                              aria-label={
                                layerVisible
                                  ? t("layerVisibilityHideAriaLabel")
                                  : t("layerVisibilityShowAriaLabel")
                              }
                              onClick={(event) => {
                                event.stopPropagation();
                                onToggleLayerVisibility(element.id);
                              }}
                              onPointerDown={(event) => event.stopPropagation()}
                            >
                              {layerVisible ? (
                                <Eye className="size-4" aria-hidden />
                              ) : (
                                <EyeOff className="size-4" aria-hidden />
                              )}
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                                  aria-label={t("layerActionsMenuAriaLabel")}
                                >
                                  <EllipsisVerticalIcon
                                    className="size-4"
                                    aria-hidden
                                  />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="min-w-40"
                              >
                                <DropdownMenuItem
                                  onSelect={() => onReorder(element.id, "up")}
                                >
                                  <ArrowUp className="size-4" aria-hidden />
                                  {t("moveUp")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => onReorder(element.id, "down")}
                                >
                                  <ArrowDown className="size-4" aria-hidden />
                                  {t("moveDown")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => onDuplicateLayer(element.id)}
                                >
                                  <Copy className="size-4" aria-hidden />
                                  {t("duplicateLayer")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() =>
                                    setLayerRename({
                                      elementId: element.id,
                                      draft: element.name,
                                    })
                                  }
                                >
                                  <PencilLine className="size-4" aria-hidden />
                                  {t("renameLayer")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() =>
                                    onToggleLayerVisibility(element.id)
                                  }
                                >
                                  {layerVisible ? (
                                    <EyeOff className="size-4" aria-hidden />
                                  ) : (
                                    <Eye className="size-4" aria-hidden />
                                  )}
                                  {layerVisible
                                    ? t("layerHideFromCanvas")
                                    : t("layerShowOnCanvas")}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => onRemove(element.id)}
                                >
                                  <Trash2 className="size-4" aria-hidden />
                                  {t("delete")}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </Card>
                      </ContextMenuTrigger>
                      <ContextMenuContent className="min-w-40">
                        <ContextMenuItem
                          onSelect={() => onReorder(element.id, "up")}
                        >
                          <ArrowUp className="size-4" aria-hidden />
                          {t("moveUp")}
                        </ContextMenuItem>
                        <ContextMenuItem
                          onSelect={() => onReorder(element.id, "down")}
                        >
                          <ArrowDown className="size-4" aria-hidden />
                          {t("moveDown")}
                        </ContextMenuItem>
                        <ContextMenuItem
                          onSelect={() => onDuplicateLayer(element.id)}
                        >
                          <Copy className="size-4" aria-hidden />
                          {t("duplicateLayer")}
                        </ContextMenuItem>
                        <ContextMenuItem
                          onSelect={() =>
                            setLayerRename({
                              elementId: element.id,
                              draft: element.name,
                            })
                          }
                        >
                          <PencilLine className="size-4" aria-hidden />
                          {t("renameLayer")}
                        </ContextMenuItem>
                        <ContextMenuItem
                          onSelect={() => onToggleLayerVisibility(element.id)}
                        >
                          {layerVisible ? (
                            <EyeOff className="size-4" aria-hidden />
                          ) : (
                            <Eye className="size-4" aria-hidden />
                          )}
                          {layerVisible
                            ? t("layerHideFromCanvas")
                            : t("layerShowOnCanvas")}
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                        <ContextMenuItem
                          variant="destructive"
                          onSelect={() => onRemove(element.id)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                          {t("delete")}
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="add" className="mt-0 px-4 pt-2 pb-4 outline-none">
            <ul className="flex flex-col gap-2">
              {ADD_CANVAS_ELEMENT_TYPES.map(({ type, labelKey }) => {
                const AddTypeIcon = LAYER_TYPE_ICONS[type];
                return (
                  <li key={type}>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex h-auto w-full items-center gap-3 px-4 py-3 font-medium"
                      onClick={() => onAdd(type)}
                    >
                      <AddTypeIcon
                        className="size-5 shrink-0 text-primary"
                        aria-hidden
                        strokeWidth={2}
                      />
                      <span className="min-w-0 flex-1 text-left">
                        {t(labelKey)}
                      </span>
                      <Plus
                        className="size-5 shrink-0 text-primary"
                        aria-hidden
                        strokeWidth={2}
                      />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </TabsContent>
        </ScrollArea>
      </Tabs>

      <Dialog
        open={layerRename != null}
        onOpenChange={(open) => {
          if (!open) {
            setLayerRename(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("renameLayerTitle")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="editor-layer-rename-input">{t("layerName")}</Label>
            <Input
              id="editor-layer-rename-input"
              value={layerRename?.draft ?? ""}
              onChange={(event) =>
                setLayerRename((prev) =>
                  prev ? { ...prev, draft: event.target.value } : prev,
                )
              }
              maxLength={120}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  const trimmed = layerRename?.draft.trim() ?? "";
                  if (trimmed && layerRename) {
                    onRenameLayer(layerRename.elementId, trimmed);
                    setLayerRename(null);
                  }
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLayerRename(null)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!(layerRename?.draft.trim() ?? "")}
              onClick={() => {
                const trimmed = layerRename?.draft.trim() ?? "";
                if (!trimmed || !layerRename) {
                  return;
                }
                onRenameLayer(layerRename.elementId, trimmed);
                setLayerRename(null);
              }}
            >
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

      <Dialog
        open={deleteProjectDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteProjectDialogOpen(false);
            setDeleteProjectError(null);
          }
        }}
      >
        <DialogContent showCloseButton={!deleteProjectSaving}>
          <DialogHeader>
            <DialogTitle>{t("deleteProjectConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {t("deleteProjectConfirmDescription")}
            </DialogDescription>
          </DialogHeader>
          {deleteProjectError ? (
            <p className="text-sm text-destructive">{deleteProjectError}</p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleteProjectSaving}
              onClick={() => setDeleteProjectDialogOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteProjectSaving}
              onClick={() => void handleDeleteProjectConfirm()}
            >
              {deleteProjectSaving ? "…" : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
