import { useEffect, useMemo, useReducer, useState } from "react";

import {
  createInitialEditorState,
  editorReducer,
  getSelectedElement,
  type EditorProject,
  type ElementType,
} from "@/entities/project";
import { useAuth } from "@/entities/user";
import { useSaveProject, useExportPoster } from "@/features/save-project";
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
  const { exportPoster, isExporting } = useExportPoster();

  const [state, dispatch] = useReducer(
    editorReducer,
    createInitialEditorState(initialProject),
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedElement = useMemo(() => getSelectedElement(state), [state]);

  useEffect(() => {
    document.title = `${state.project.name} | Mappy-Stars`;
  }, [state.project.name]);

  useEffect(() => {
    dispatch({ type: "load", project: initialProject });
  }, [initialProject]);

  const handleSave = async () => {
    setError(null);
    setFeedback(null);

    try {
      const project = await save(state.project);
      dispatch({ type: "load", project });
      dispatch({
        type: "select",
        elementId:
          project.elements.find(
            (element) => element.id === state.selectedElementId,
          )?.id ??
          project.elements[0]?.id ??
          null,
      });
      dispatch({ type: "markSaved" });
      setFeedback(t("saveSuccess"));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Save failed");
    }
  };

  const handleExport = async (format: "png" | "pdf") => {
    setError(null);
    setFeedback(null);

    try {
      let activeProject = state.project;

      if (state.isDirty) {
        activeProject = await save(state.project);
        dispatch({ type: "load", project: activeProject });
        dispatch({ type: "markSaved" });
      }

      await exportPoster(activeProject.id, format);
      setFeedback(t("exportSuccess"));
    } catch (exportError) {
      setError(
        exportError instanceof Error ? exportError.message : "Export failed",
      );
    }
  };

  const planFooterText = session
    ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
    : t("authHint");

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
            projectName={state.project.name}
            subscriptionTier={session?.user.subscriptionTier ?? null}
            isDirty={state.isDirty}
            lastSavedAt={state.lastSavedAt}
            feedback={feedback}
            error={error}
            onSave={handleSave}
            isSaving={isSaving}
            onExportPng={() => handleExport("png")}
            onExportPdf={() => handleExport("pdf")}
            isExporting={isExporting}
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
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col xl:h-full">
          <CanvasStage
            project={state.project}
            selectedElementId={state.selectedElementId}
            accessToken={session?.accessToken ?? null}
            onSelect={(elementId) =>
              dispatch({
                type: "select",
                elementId: elementId || null,
              })
            }
            onMove={(elementId, x, y) =>
              dispatch({ type: "moveElement", elementId, x, y })
            }
          />
        </div>

        <div className="min-h-0 xl:h-full">
          <InspectorPanel
            project={state.project}
            selectedElement={selectedElement}
            currentLocale={locale}
            onLocaleChange={setLocale}
            planFooterText={planFooterText}
            user={session?.user ?? null}
            onLogout={logout}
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
