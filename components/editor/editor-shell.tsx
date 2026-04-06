"use client";

import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useEffect, useMemo, useReducer, useState } from "react";
import { useTheme } from "next-themes";

import {
  createExportJob,
  downloadExportJob,
  saveEditorState,
} from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import {
  createInitialEditorState,
  editorReducer,
  getSelectedElement,
} from "@/lib/editor/reducer";
import { useLocale } from "@/lib/i18n/locale-context";
import { EditorProject, ElementType } from "@/types/editor";
import { CanvasStage } from "./canvas-stage";
import { ElementTreePanel } from "./element-tree-panel";
import { InspectorPanel } from "./inspector-panel";
import { LocaleSwitcher } from "../shared/locale-switcher";
import { ThemeToggle } from "../shared/theme-toggle";

interface EditorShellProps {
  initialProject: EditorProject;
}

export function EditorShell({ initialProject }: EditorShellProps) {
  const { session } = useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const [state, dispatch] = useReducer(
    editorReducer,
    createInitialEditorState(initialProject),
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const selectedElement = useMemo(() => getSelectedElement(state), [state]);
  const isDark = resolvedTheme === "dark";
  const shellBg = isDark ? "gray.950" : "gray.50";
  const border = isDark ? "gray.700" : "gray.200";

  useEffect(() => {
    dispatch({ type: "load", project: initialProject });
  }, [initialProject]);

  const handleSave = async () => {
    setError(null);
    setFeedback(null);
    setIsSaving(true);

    try {
      if (!session) {
        throw new Error(t("authHint"));
      }

      const project = await saveEditorState(session.accessToken, state.project);
      dispatch({ type: "load", project });
      dispatch({
        type: "select",
        elementId:
          project.elements.find((element) => element.id === state.selectedElementId)?.id ??
          project.elements[0]?.id ??
          null,
      });
      dispatch({ type: "markSaved" });
      setFeedback(t("saveSuccess"));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async (format: "png" | "pdf") => {
    setError(null);
    setFeedback(null);
    setIsExporting(true);

    try {
      if (!session) {
        throw new Error(t("authHint"));
      }

      if (session.user.subscriptionTier !== "PRO") {
        throw new Error(t("proRequired"));
      }

      let activeProject = state.project;

      if (state.isDirty) {
        activeProject = await saveEditorState(session.accessToken, state.project);
        dispatch({ type: "load", project: activeProject });
        dispatch({ type: "markSaved" });
      }

      const job = await createExportJob(session.accessToken, activeProject.id, format);

      if (job.status === "completed" && job.fileName) {
        await downloadExportJob(session.accessToken, job.id, job.fileName);
      }

      setFeedback(t("exportSuccess"));
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Stack minH="100vh" bg={shellBg} px={{ base: "4", lg: "6" }} py="5" gap="5">
      <Flex
        justify="space-between"
        align={{ base: "start", lg: "center" }}
        direction={{ base: "column", lg: "row" }}
        gap="4"
      >
        <Stack gap="1">
          <HStack>
            <Heading size="lg">{state.project.name}</Heading>
            {session ? <Badge>{`${t("plan")}: ${session.user.subscriptionTier}`}</Badge> : null}
          </HStack>
          <Text color="gray.500">
            {state.isDirty ? t("statusUnsaved") : t("statusSynced")}
            {state.lastSavedAt ? ` • ${t("lastSaved")}: ${new Date(state.lastSavedAt).toLocaleTimeString()}` : ""}
          </Text>
          {feedback ? <Text color="green.500">{feedback}</Text> : null}
          {error ? <Text color="red.400">{error}</Text> : null}
        </Stack>

        <HStack wrap="wrap" gap="2">
          <Button onClick={handleSave} loading={isSaving}>
            {t("save")}
          </Button>
          <Button variant="outline" onClick={() => handleExport("png")} loading={isExporting}>
            {t("exportPng")}
          </Button>
          <Button variant="outline" onClick={() => handleExport("pdf")} loading={isExporting}>
            {t("exportPdf")}
          </Button>
          <LocaleSwitcher />
          <ThemeToggle />
        </HStack>
      </Flex>

      <Grid
        templateColumns={{ base: "1fr", xl: "300px minmax(0, 1fr) 320px" }}
        gap="5"
        alignItems="start"
      >
        <ElementTreePanel
          elements={state.project.elements}
          selectedElementId={state.selectedElementId}
          onSelect={(elementId) => dispatch({ type: "select", elementId })}
          onAdd={(elementType: ElementType) => dispatch({ type: "addElement", elementType })}
          onReorder={(elementId, direction) =>
            dispatch({ type: "reorderElement", elementId, direction })
          }
          onRemove={(elementId) => dispatch({ type: "removeElement", elementId })}
        />

        <CanvasStage
          project={state.project}
          selectedElementId={state.selectedElementId}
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
      </Grid>

      <Box
        borderWidth="1px"
        borderColor={border}
        borderRadius="2xl"
        p="4"
        bg={isDark ? "gray.900" : "white"}
      >
        <Text color="gray.500">
          {session ? `${t("currentPlan")}: ${session.user.subscriptionTier}` : t("authHint")}
        </Text>
      </Box>
    </Stack>
  );
}
