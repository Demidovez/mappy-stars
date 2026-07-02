import { ArrowLeftIcon } from "lucide-react";
import { type ChangeEvent, type KeyboardEvent, useCallback } from "react";

import { normalizeStarMapConfig, patchStarMapDimensionsForResize } from "@/shared/api";
import { coerceDividerCustomShape, dividerSizeForCustomShapeWidth } from "@/shared/lib/divider-shapes/custom-shape";
import { isDividerCustomShapeType } from "@/shared/lib/divider-type";
import {
  elementCenterOffsetXFromPoster,
  elementCenterOffsetYFromPoster,
  elementLeftFromCenterOffsetX,
  elementTopFromCenterOffsetY,
  handlePosterRoundedPxArrowKey,
} from "@/shared/lib/poster-dimension-cm";
import { Button, CmBackedPosterPxInput, Input as ShadcnInput } from "@/shared/ui";

import { CanvasFrameFields } from "./fields/CanvasFrameFields";
import { CoordinatesFields } from "./fields/CoordinatesFields";
import { DateFields } from "./fields/DateFields";
import { DividerFields } from "./fields/DividerFields";
import { ImageFields } from "./fields/ImageFields";
import { StarMapFields } from "./fields/StarMapFields";
import { TextFields } from "./fields/TextFields";
import { INSPECTOR_SELECTION_BACK_BUTTON_CLASS } from "./inspector-panel-header-styles";
import { InspectorLayerActionsMenu } from "./InspectorLayerActionsMenu";
import { InspectorPanelHeaderCard } from "./InspectorPanelHeaderCard";
import { InspectorSectionCard } from "./InspectorSectionCard";
import { StarMapRingDetailPanel } from "./rings/StarMapRingDetailPanel";
import { StarMapRingsListSection } from "./rings/StarMapRingsListSection";
import { Field } from "./ui/Field";

import type { EditorElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

const INSPECTOR_LAYER_SETTINGS_TYPES: ReadonlySet<EditorElement["type"]> = new Set([
  "star-map",
  "date",
  "divider",
  "text",
  "coordinates",
]);

type InspectorSingleSelectionBlockProps = {
  mapRingFrameEditor: null | { elementId: string; frameId: string };
  posterHeight: number;
  posterWidth: number;
  primaryElement: EditorElement;
  user: ApiUser | null;
  hideHeader?: boolean;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onDuplicateLayer: (elementId: string) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onMapRingFrameEditorChange: (next: null | { elementId: string; frameId: string }) => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  t: (key: string) => string;
};

export const InspectorSingleSelectionBlock = ({
  hideHeader = false,
  primaryElement,
  posterWidth,
  posterHeight,
  user,
  t,
  mapRingFrameEditor,
  onMapRingFrameEditorChange,
  onElementChange,
  onConfigChange,
  onClearSelection,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
}: InspectorSingleSelectionBlockProps) => {
  const ringDetailFrame =
    primaryElement.type === "star-map" && mapRingFrameEditor?.elementId === primaryElement.id
      ? normalizeStarMapConfig(primaryElement.config).mapRingFrames.find((f) => f.id === mapRingFrameEditor.frameId)
      : undefined;

  const primaryIsCircleStarMap =
    primaryElement.type === "star-map" && normalizeStarMapConfig(primaryElement.config).shape === "circle";

  const primaryIsCustomShapeDivider =
    primaryElement.type === "divider" && isDividerCustomShapeType(primaryElement.config.type);

  const primaryHeightLocked = primaryIsCircleStarMap || primaryIsCustomShapeDivider;

  const handleBack = useCallback(() => {
    onMapRingFrameEditorChange(null);
  }, [onMapRingFrameEditorChange]);

  const handleClearSelection = useCallback(() => {
    onClearSelection();
  }, [onClearSelection]);

  const handlePositionXChange = useCallback(
    (dxPx: number) => {
      onElementChange(primaryElement.id, {
        x: elementLeftFromCenterOffsetX(dxPx, primaryElement.width, posterWidth),
      });
    },
    [onElementChange, primaryElement.id, primaryElement.width, posterWidth],
  );

  const handlePositionXKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => elementCenterOffsetXFromPoster(primaryElement.x, primaryElement.width, posterWidth),
        applyPx: (nextDxPx) =>
          onElementChange(primaryElement.id, {
            x: elementLeftFromCenterOffsetX(nextDxPx, primaryElement.width, posterWidth),
          }),
      });
    },
    [onElementChange, primaryElement.id, primaryElement.x, primaryElement.width, posterWidth],
  );

  const handlePositionYChange = useCallback(
    (dyPx: number) => {
      onElementChange(primaryElement.id, {
        y: elementTopFromCenterOffsetY(dyPx, primaryElement.height, posterHeight),
      });
    },
    [onElementChange, primaryElement.id, primaryElement.height, posterHeight],
  );

  const handlePositionYKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => elementCenterOffsetYFromPoster(primaryElement.y, primaryElement.height, posterHeight),
        applyPx: (nextDyPx) =>
          onElementChange(primaryElement.id, {
            y: elementTopFromCenterOffsetY(nextDyPx, primaryElement.height, posterHeight),
          }),
      });
    },
    [onElementChange, primaryElement.id, primaryElement.y, primaryElement.height, posterHeight],
  );

  const handleWidthChange = useCallback(
    (next: number) => {
      if (primaryElement.type === "star-map") {
        onElementChange(
          primaryElement.id,
          patchStarMapDimensionsForResize(primaryElement, next, primaryIsCircleStarMap ? next : primaryElement.height),
        );
      } else if (primaryIsCustomShapeDivider) {
        onElementChange(
          primaryElement.id,
          dividerSizeForCustomShapeWidth(next, coerceDividerCustomShape(primaryElement.config.customShape)),
        );
      } else {
        onElementChange(primaryElement.id, {
          width: next,
        });
      }
    },
    [onElementChange, primaryElement, primaryIsCircleStarMap, primaryIsCustomShapeDivider],
  );

  const handleWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => primaryElement.width,
        applyPx: (next) => {
          if (primaryElement.type === "star-map") {
            onElementChange(
              primaryElement.id,
              patchStarMapDimensionsForResize(
                primaryElement,
                next,
                primaryIsCircleStarMap ? next : primaryElement.height,
              ),
            );
          } else if (primaryIsCustomShapeDivider) {
            onElementChange(
              primaryElement.id,
              dividerSizeForCustomShapeWidth(next, coerceDividerCustomShape(primaryElement.config.customShape)),
            );
          } else {
            onElementChange(primaryElement.id, {
              width: next,
            });
          }
        },
      });
    },
    [onElementChange, primaryElement, primaryIsCircleStarMap, primaryIsCustomShapeDivider],
  );

  const handleHeightChange = useCallback(
    (nh: number) => {
      if (primaryHeightLocked) {
        return;
      }

      if (primaryElement.type === "star-map") {
        onElementChange(primaryElement.id, patchStarMapDimensionsForResize(primaryElement, primaryElement.width, nh));
      } else {
        onElementChange(primaryElement.id, {
          height: nh,
        });
      }
    },
    [onElementChange, primaryElement, primaryHeightLocked],
  );

  const handleHeightKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (primaryHeightLocked) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => primaryElement.height,
        applyPx: (next) =>
          primaryElement.type === "star-map"
            ? onElementChange(
                primaryElement.id,
                patchStarMapDimensionsForResize(primaryElement, primaryElement.width, next),
              )
            : onElementChange(primaryElement.id, {
                height: next,
              }),
      });
    },
    [onElementChange, primaryElement, primaryHeightLocked],
  );

  const handleRotationChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onElementChange(primaryElement.id, {
        rotation: Number(event.target.value),
      });
    },
    [onElementChange, primaryElement.id],
  );

  const handleOpenRing = useCallback(
    (frameId: string) => {
      onMapRingFrameEditorChange({
        elementId: primaryElement.id,
        frameId,
      });
    },
    [onMapRingFrameEditorChange, primaryElement.id],
  );

  if (ringDetailFrame && primaryElement.type === "star-map") {
    return (
      <StarMapRingDetailPanel
        element={primaryElement}
        frame={ringDetailFrame}
        hideHeader={hideHeader}
        onBack={handleBack}
        onConfigChange={onConfigChange}
      />
    );
  }

  const hasTypeContent = INSPECTOR_LAYER_SETTINGS_TYPES.has(primaryElement.type);

  const canvasFrameSection =
    primaryElement.type === "canvas-frame" ? (
      <InspectorSectionCard title={t("inspectorSectionLayerSettings")}>
        <CanvasFrameFields element={primaryElement} onConfigChange={onConfigChange} />
      </InspectorSectionCard>
    ) : null;

  const layoutSections = (
    <>
      <InspectorSectionCard title={t("inspectorSectionPosition")}>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("positionX")}>
            <CmBackedPosterPxInput
              centerOffsetSnapMaxAbsPx={1}
              onKeyDown={handlePositionXKeyDown}
              onPxChange={handlePositionXChange}
              px={elementCenterOffsetXFromPoster(primaryElement.x, primaryElement.width, posterWidth)}
            />
          </Field>

          <Field label={t("positionY")}>
            <CmBackedPosterPxInput
              centerOffsetSnapMaxAbsPx={1}
              onKeyDown={handlePositionYKeyDown}
              onPxChange={handlePositionYChange}
              px={elementCenterOffsetYFromPoster(primaryElement.y, primaryElement.height, posterHeight)}
            />
          </Field>
        </div>
      </InspectorSectionCard>

      <InspectorSectionCard title={t("inspectorSectionSize")}>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("width")}>
            <CmBackedPosterPxInput
              onKeyDown={handleWidthKeyDown}
              onPxChange={handleWidthChange}
              px={primaryElement.width}
            />
          </Field>

          <Field label={t("height")}>
            <CmBackedPosterPxInput
              aria-disabled={primaryHeightLocked}
              disabled={primaryHeightLocked}
              onKeyDown={handleHeightKeyDown}
              onPxChange={handleHeightChange}
              px={primaryElement.height}
            />
          </Field>
        </div>
      </InspectorSectionCard>

      <InspectorSectionCard title={t("inspectorSectionRotation")}>
        <Field label={t("rotation")}>
          <ShadcnInput onChange={handleRotationChange} type="number" value={primaryElement.rotation} />
        </Field>
      </InspectorSectionCard>

      {hasTypeContent ? (
        <InspectorSectionCard title={t("inspectorSectionLayerSettings")}>
          {primaryElement.type === "star-map" && (
            <StarMapFields element={primaryElement} onConfigChange={onConfigChange} />
          )}
          {primaryElement.type === "date" && <DateFields element={primaryElement} onConfigChange={onConfigChange} />}
          {primaryElement.type === "divider" && (
            <DividerFields
              element={primaryElement}
              onConfigChange={onConfigChange}
              onElementChange={onElementChange}
              user={user}
            />
          )}
          {primaryElement.type === "text" && <TextFields element={primaryElement} onConfigChange={onConfigChange} />}
          {primaryElement.type === "coordinates" && (
            <CoordinatesFields element={primaryElement} onConfigChange={onConfigChange} />
          )}
        </InspectorSectionCard>
      ) : null}

      {primaryElement.type === "star-map" ? (
        <InspectorSectionCard title={t("starMapRingsSection")}>
          <StarMapRingsListSection
            element={primaryElement}
            onConfigChange={onConfigChange}
            onOpenRing={handleOpenRing}
          />
        </InspectorSectionCard>
      ) : null}

      {primaryElement.type === "image" ? (
        <InspectorSectionCard title={t("inspectorImageLayerSectionLabel")}>
          <ImageFields element={primaryElement} onConfigChange={onConfigChange} user={user} />
        </InspectorSectionCard>
      ) : null}
    </>
  );

  return (
    <>
      {hideHeader ? null : (
        <InspectorPanelHeaderCard
          selectionRow={
            <>
              <Button
                aria-label={t("inspectorClearSelectionAria")}
                className={INSPECTOR_SELECTION_BACK_BUTTON_CLASS}
                onClick={handleClearSelection}
                size="icon"
                type="button"
                variant="ghost"
              >
                <ArrowLeftIcon aria-hidden className="size-4" />
              </Button>
              <h3 className="min-w-0 flex-1 truncate text-base font-semibold leading-none text-foreground">
                {primaryElement.name}
              </h3>
              <InspectorLayerActionsMenu
                element={primaryElement}
                onDuplicateLayer={onDuplicateLayer}
                onOpenLayerRename={onOpenLayerRename}
                onRemoveLayer={onRemoveLayer}
                onToggleLayerVisibility={onToggleLayerVisibility}
                t={t}
              />
            </>
          }
        />
      )}

      {canvasFrameSection ?? layoutSections}
    </>
  );
};
