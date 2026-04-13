import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import {
  createInitialEditorState,
  editorReducer,
  getSelectedElement,
  type EditorProject,
  type ElementType,
} from "@/entities/project";
import { useAuth } from "@/entities/user";
import { useSaveProject, useExportPoster } from "@/features/save-project";
import { getEditorAutosaveDebounceMs } from "@/shared/lib/editor-autosave";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { CanvasStage } from "./canvas-stage";
import { ElementTreePanel } from "./element-tree-panel";
import { InspectorPanel } from "./inspector-panel";

interface EditorShellProps {
  initialProject: EditorProject;
}

export function EditorShell({ initialProject }: EditorShellProps) {
  const { session, logout } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { save, isSaving } = useSaveProject();
  const saveRef = useRef(save);
  const { exportPoster, isExporting } = useExportPoster();

  const [state, dispatch] = useReducer(
    editorReducer,
    createInitialEditorState(initialProject),
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const revealLayerListSeqRef = useRef(0);
  const [revealLayerListRequest, setRevealLayerListRequest] = useState<{
    elementId: string;
    requestId: number;
  } | null>(null);

  const stateRef = useRef(state);

  const saveErrorToastIdRef = useRef<number | null>(null);
  const saveErrorToastSeqRef = useRef(0);

  const dismissSaveErrorToast = useCallback(() => {
    const id = saveErrorToastIdRef.current;
    if (id != null) {
      toast.dismiss(id);
      saveErrorToastIdRef.current = null;
    }
  }, []);

  const autosaveDebounceMs = useMemo(() => getEditorAutosaveDebounceMs(), []);

  const selectedElement = useMemo(() => getSelectedElement(state), [state]);

  useEffect(() => {
    document.title = `${state.project.name} | Mappy-Stars`;
  }, [state.project.name]);

  useEffect(() => {
    dispatch({ type: "load", project: initialProject });
  }, [initialProject]);

  const flushSave = async (project: EditorProject, silent: boolean) => {
    if (!silent) {
      setFeedback(null);
    }
    try {
      const saved = await saveRef.current(project);
      const selId = stateRef.current.selectedElementId;
      dispatch({ type: "load", project: saved });
      dispatch({
        type: "select",
        elementId:
          selId != null && saved.elements.some((e) => e.id === selId)
            ? selId
            : null,
      });
      dispatch({ type: "markSaved" });
      if (!silent) {
        setFeedback(t("saveSuccess"));
      }
      dismissSaveErrorToast();
      return saved;
    } catch (saveError) {
      const message =
        saveError instanceof Error ? saveError.message : "Save failed";
      dismissSaveErrorToast();
      const toastId = ++saveErrorToastSeqRef.current;
      saveErrorToastIdRef.current = toastId;
      toast.error(t("saveErrorToastTitle"), {
        id: toastId,
        description: message,
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: t("retry"),
          onClick: (event) => {
            event.preventDefault();
            dismissSaveErrorToast();
            void (async () => {
              const latest = stateRef.current;
              if (!latest.isDirty) {
                return;
              }
              try {
                await flushSaveRef.current(latest.project, true);
              } catch {
                /* new error toast from flushSave */
              }
            })();
          },
        },
      });
      throw saveError;
    }
  };

  const flushSaveRef = useRef(flushSave);

  useEffect(() => {
    saveRef.current = save;
    stateRef.current = state;
    flushSaveRef.current = flushSave;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }
      if (
        target.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog']",
        )
      ) {
        return;
      }
      if (stateRef.current.selectedElementId === null) {
        return;
      }
      event.preventDefault();
      dispatch({ type: "select", elementId: null });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch]);

  useEffect(() => {
    if (!state.isDirty) {
      return;
    }
    const timer = window.setTimeout(() => {
      void (async () => {
        const latest = stateRef.current;
        if (!latest.isDirty) {
          return;
        }
        try {
          await flushSaveRef.current(latest.project, true);
        } catch {
          // Error state is set inside flushSave
        }
      })();
    }, autosaveDebounceMs);
    return () => window.clearTimeout(timer);
  }, [state.project, state.isDirty, autosaveDebounceMs]);

  const handleCanvasSelect = useCallback((elementId: string | null) => {
    dispatch({ type: "select", elementId });
    if (elementId != null) {
      revealLayerListSeqRef.current += 1;
      setRevealLayerListRequest({
        elementId,
        requestId: revealLayerListSeqRef.current,
      });
    }
  }, []);

  const handleRevealLayerListRequestHandled = useCallback(() => {
    setRevealLayerListRequest(null);
  }, []);

  const handleExport = async (format: "png" | "pdf") => {
    setError(null);
    setFeedback(null);

    try {
      let activeProject = state.project;

      if (state.isDirty) {
        activeProject = await flushSave(state.project, true);
      }

      await exportPoster(activeProject.id, format);
    } catch (exportError) {
      const msg =
        exportError instanceof Error ? exportError.message : "Export failed";
      if (!state.isDirty) {
        setError(msg);
      }
    }
  };

  return (
    <div
      className={cn(
        "flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
      )}
    >
      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 gap-0 xl:grid-cols-[300px_minmax(0,1fr)_320px] xl:grid-rows-1",
        )}
      >
        <div className="min-h-0 xl:h-full">
          <ElementTreePanel
            projectId={state.project.id}
            isAuthenticated={Boolean(session)}
            onProjectMetaPatched={(patch) =>
              dispatch({ type: "patchProjectMeta", patch })
            }
            projectName={state.project.name}
            projectDescription={state.project.description}
            feedback={feedback}
            error={error}
            elements={state.project.elements}
            selectedElementId={state.selectedElementId}
            onSelect={(elementId) => dispatch({ type: "select", elementId })}
            onAdd={(elementType: ElementType) =>
              dispatch({ type: "addElement", elementType })
            }
            onReorder={(elementId, direction) =>
              dispatch({ type: "reorderElement", elementId, direction })
            }
            onRemove={(elementId) =>
              dispatch({ type: "removeElement", elementId })
            }
            onRenameLayer={(elementId, name) =>
              dispatch({ type: "updateElement", elementId, patch: { name } })
            }
            onToggleLayerVisibility={(elementId) => {
              const el = state.project.elements.find((e) => e.id === elementId);
              if (!el) {
                return;
              }
              const currentlyVisible = el.visible !== false;
              dispatch({
                type: "updateElement",
                elementId,
                patch: { visible: !currentlyVisible },
              });
              if (currentlyVisible && state.selectedElementId === elementId) {
                dispatch({ type: "select", elementId: null });
              }
            }}
            revealLayerListRequest={revealLayerListRequest}
            onRevealLayerListRequestHandled={
              handleRevealLayerListRequestHandled
            }
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col xl:h-full">
          <CanvasStage
            project={state.project}
            selectedElementId={state.selectedElementId}
            isAuthenticated={Boolean(session)}
            onSelect={handleCanvasSelect}
            onMove={(elementId, x, y) =>
              dispatch({ type: "moveElement", elementId, x, y })
            }
            onRemoveElement={(elementId) =>
              dispatch({ type: "removeElement", elementId })
            }
          />
        </div>

        <div className="min-h-0 xl:h-full">
          <InspectorPanel
            project={state.project}
            selectedElement={selectedElement}
            currentLocale={locale}
            onLocaleChange={setLocale}
            user={session?.user ?? null}
            onLogout={logout}
            saveFooterPending={state.isDirty || isSaving}
            onExportPng={() => handleExport("png")}
            onExportPdf={() => handleExport("pdf")}
            isExporting={isExporting}
            onProjectFieldChange={(field, value) =>
              dispatch({ type: "setProjectField", field, value })
            }
            onElementChange={(elementId, patch) =>
              dispatch({ type: "updateElement", elementId, patch })
            }
            onConfigChange={(elementId, patch) =>
              dispatch({ type: "updateConfig", elementId, patch })
            }
          />
        </div>
      </div>
    </div>
  );
}
