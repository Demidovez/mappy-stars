import { type Dispatch, type SetStateAction } from "react";

import {
  type EditorElement,
  type EditorProject,
  type ElementType,
  type PosterBackgroundField,
} from "@/entities/project/types";
import { type ApiUser } from "@/shared/api";

import { type CanvasStageProps } from "../canvas-stage/utils/types";
import { type RevealInspectorSectionRequest } from "../inspector/inspector-section-targets";

import type { PosterSizePresetId } from "@/shared/lib/export-credit-pricing";

export type OnBackgroundFieldChange = (field: PosterBackgroundField, value: boolean | null | number | string) => void;

export type MobileEditorPanel = "add" | "layers" | "properties" | null;

/**
 * Explicit sheet request from the bottom nav / sheet chrome.
 * `null` = canvas (no sheet). Selection alone does not open Properties —
 * that keeps the canvas free for move/resize on touch.
 */
export type MobilePanelOverride = MobileEditorPanel;

/** Stable key for comparing selection snapshots (order-independent). */
export function buildMobileSelectionKey(selectedElementIds: readonly string[]): string {
  return [...selectedElementIds].sort().join("|");
}

/** Resolves which bottom sheet is visible from the explicit panel override. */
export function resolveMobileActivePanel(panelOverride: MobilePanelOverride): MobileEditorPanel {
  return panelOverride;
}

export type EditorLayoutCanvasProps = Pick<
  CanvasStageProps,
  | "canRedo"
  | "canUndo"
  | "guestToken"
  | "historyHudVisible"
  | "isAuthenticated"
  | "layerOrderDragActiveId"
  | "layerOrderDragPreview"
  | "layerOrderPreviewElements"
  | "onCanvasElementDragEnd"
  | "onCanvasElementDragStart"
  | "onMarqueeSelect"
  | "onMoveElements"
  | "onMoveGestureStart"
  | "onRedo"
  | "onRemoveSelected"
  | "onRevealCanvasSelectionRequestHandled"
  | "onSelect"
  | "onStarMapResize"
  | "onStarMapResizeGestureEnd"
  | "onUndo"
  | "project"
  | "revealCanvasSelectionRequest"
  | "selectedElementIds"
> & {
  zoomHudBottomOffsetClassName?: string;
};

export type OnPosterCanvasSizeChange = (width: number, height: number, posterSizePresetId: PosterSizePresetId) => void;

export type EditorLayoutSharedProps = {
  canvas: EditorLayoutCanvasProps;
  elements: EditorElement[];
  isAuthenticated: boolean;
  isExporting: boolean;
  isMobile: boolean;
  layerRename: null | { draft: string; elementId: string };
  onBackgroundFieldChange: OnBackgroundFieldChange;
  onPosterCanvasSizeChange: OnPosterCanvasSizeChange;
  project: EditorProject;
  saveFooterPending: boolean;
  selectedElementIds: readonly string[];
  selectedElements: EditorElement[];
  setLayerRename: Dispatch<SetStateAction<null | { draft: string; elementId: string }>>;
  user: ApiUser | null;
  revealInspectorSectionRequest?: null | RevealInspectorSectionRequest;
  revealLayerListRequest?: null | { elementId: string; requestId: number };
  onAdd: (elementType: ElementType) => void;
  onBuyCredits: () => void;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onDuplicateLayer: (elementId: string) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onProjectMetaPatched: (patch: { name?: string; updatedAt?: string }) => void;
  onRemoveLayer: (elementId: string) => void;
  onRenameLayer: (elementId: string, name: string) => void;
  onSelectLayer: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onColorPickerDismiss?: () => void;
  onColorPickerOpen?: () => void;
  onDuplicateProject?: () => Promise<void>;
  onFontFamilyDismiss?: () => void;
  onFontFamilyOpen?: () => void;
  onLayerOrderDragActiveIdChange?: (elementId: null | string) => void;
  onLayerOrderDragChange?: (active: boolean) => void;
  onLayerOrderPreviewChange?: (elements: EditorElement[] | null) => void;
  onRevealInspectorSectionRequestHandled?: () => void;
  onRevealLayerListRequestHandled?: () => void;
};

/**
 * Returns the mobile panel after a selection change.
 * Selection no longer forces Properties open — canvas stays free unless the user
 * already has a sheet open (Layers/Add → Properties is handled by the layout view).
 */
export function resolveMobilePanelOnSelectionChange(
  previousPanel: MobileEditorPanel,
  selectedCount: number,
): MobileEditorPanel {
  if (selectedCount === 0 && previousPanel === "properties") {
    // Empty selection still shows poster/canvas settings in Properties — keep it.
    return previousPanel;
  }

  return previousPanel;
}
