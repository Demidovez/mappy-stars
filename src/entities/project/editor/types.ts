import { type PosterSizePresetId } from "@/shared/lib/export-credit-pricing";

import { type EditorElement, type EditorProject, type ElementType, type PosterBackgroundField } from "../types";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

export interface EditorState {
  isDirty: boolean;
  lastSavedAt: null | string;
  project: EditorProject;
  selectedElementIds: string[];
}

export type EditorAction =
  | { activeIndex: number; overIndex: number; type: "moveElementLayerOrder" }
  | { elementId: string; name: string; type: "duplicateElement" }
  | { elementId: string; patch: Partial<EditorElement>; type: "resizeElement" }
  | { elementId: string; patch: Partial<EditorElement>; type: "updateElement" }
  | { elementId: string; patch: Record<string, unknown>; type: "updateConfig" }
  | { elementId: string; type: "moveElement"; x: number; y: number }
  | { elementId: string; type: "removeElement" }
  | { elementIds: readonly string[]; type: "removeElements" }
  | { elementIds: string[]; type: "setSelection" }
  | { elementType: ElementType; locale: Locale; type: "addElement" }
  | {
      field: PosterBackgroundField;
      type: "setBackgroundField";
      value: boolean | null | number | string;
    }
  | {
      height: number;
      type: "setCanvasSize";
      width: number;
      posterSizePresetId?: PosterSizePresetId;
    }
  | {
      moves: ReadonlyArray<{ elementId: string; x: number; y: number }>;
      type: "moveElements";
    }
  | {
      patch: Partial<Pick<EditorProject, "name" | "updatedAt">>;
      type: "patchProjectMeta";
    }
  | {
      project: EditorProject;
      selectedElementIds: string[];
      type: "restoreSnapshot";
    }
  | {
      project: EditorProject;
      selectedElementIds: string[];
      type: "syncProjectFromServer";
    }
  | { project: EditorProject; type: "load" }
  | { type: "markSaved" };
