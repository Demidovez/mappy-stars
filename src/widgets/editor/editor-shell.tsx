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
import {
  Badge,
  Button,
  useTheme,
  LocaleSwitcher,
  ThemeToggle,
} from "@/shared/ui";

import { CanvasStage } from "./canvas-stage";
import { ElementTreePanel } from "./element-tree-panel";
import { InspectorPanel } from "./inspector-panel";

interface EditorShellProps {
  initialProject: EditorProject;
}

export function EditorShell({ initialProject }: EditorShellProps) {
  const { session } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { toggleTheme, isDark } = useTheme();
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

  return (
    <div
      className={cn(
        "min-h-screen px-4 lg:px-6 py-5 flex flex-col gap-5 transition-colors duration-200",
        isDark ? "bg-slate-950 text-slate-50" : "bg-slate-50 text-slate-950",
      )}
    >
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              {state.project.name}
            </h1>
            {session && (
              <Badge variant={"secondary"}>
                {`${t("plan")}: ${session.user.subscriptionTier}`}
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {state.isDirty ? t("statusUnsaved") : t("statusSynced")}
            {state.lastSavedAt && (
              <>
                {" "}
                • {t("lastSaved")}:{" "}
                {new Date(state.lastSavedAt).toLocaleTimeString()}
              </>
            )}
          </p>
          {feedback && (
            <p className="text-sm text-green-600 dark:text-green-400 font-medium">
              {feedback}
            </p>
          )}
          {error && (
            <p className="text-sm text-red-600 dark:text-red-400 font-medium">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "..." : t("save")}
          </Button>
          <Button
            variant={"outline"}
            onClick={() => handleExport("png")}
            disabled={isExporting}
          >
            {isExporting ? "..." : t("exportPng")}
          </Button>
          <Button
            variant={"outline"}
            onClick={() => handleExport("pdf")}
            disabled={isExporting}
          >
            {isExporting ? "..." : t("exportPdf")}
          </Button>
          <LocaleSwitcher currentLocale={locale} onLocaleChange={setLocale} />
          <ThemeToggle
            onClick={toggleTheme}
            switchToLightThemeLabel={t("switchToLightTheme")}
            switchToDarkThemeLabel={t("switchToDarkTheme")}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[300px_minmax(0,1fr)_320px] gap-5 items-start">
        <ElementTreePanel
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

        <InspectorPanel
          project={state.project}
          selectedElement={selectedElement}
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

      <div
        className={cn(
          "border rounded-2xl p-4 transition-colors",
          isDark
            ? "bg-slate-900 border-slate-800"
            : "bg-white border-slate-200",
        )}
      >
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {session
            ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
            : t("authHint")}
        </p>
      </div>
    </div>
  );
}
