import { ArrowLeftIcon } from "lucide-react";
import { type KeyboardEvent, useCallback } from "react";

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
import { Button, CmBackedPosterPxInput } from "@/shared/ui";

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
import { RotationSliderField } from "./RotationSliderField";
import { Field } from "./ui/Field";

import type { InspectorSectionId } from "./inspector-section-targets";
import type { EditorElement, StarMapElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

const INSPECTOR_LAYER_SETTINGS_TYPES: ReadonlySet<EditorElement["type"]> = new Set([
  "star-map",
  "date",
  "divider",
  "text",
  "coordinates",
]);

type InspectorSingleSelectionBlockProps = {
  elements: EditorElement[];
  mapRingFrameEditor: null | { elementId: string; frameId: string };
  posterHeight: number;
  posterWidth: number;
  primaryElement: EditorElement;
  user: ApiUser | null;
  hideHeader?: boolean;
  highlightRequestId?: null | number;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onDuplicateLayer: (elementId: string) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onMapRingFrameEditorChange: (next: null | { elementId: string; frameId: string }) => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onSectionRefChange?: (sectionId: InspectorSectionId, node: HTMLDivElement | null) => void;
};

export const InspectorSingleSelectionBlock = ({
  elements,
  hideHeader = false,
  highlightRequestId = null,
  primaryElement,
  posterWidth,
  posterHeight,
  user,
  mapRingFrameEditor,
  onMapRingFrameEditorChange,
  onElementChange,
  onConfigChange,
  onClearSelection,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
  onSectionRefChange,
}: InspectorSingleSelectionBlockProps) => {
  const starMapElements = elements.filter((element): element is StarMapElement => element.type === "star-map");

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
    (rotation: number) => {
      onElementChange(primaryElement.id, { rotation });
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
      <InspectorSectionCard
        highlightRequestId={highlightRequestId}
        onSectionRefChange={onSectionRefChange}
        sectionId="layer-settings"
        title="Layer settings"
      >
        <CanvasFrameFields element={primaryElement} onConfigChange={onConfigChange} />
      </InspectorSectionCard>
    ) : null;

  const layoutSections = (
    <>
      <InspectorSectionCard title="Position">
        <div className="grid grid-cols-2 gap-4">
          <Field label="X from center (cm)">
            <CmBackedPosterPxInput
              centerOffsetSnapMaxAbsPx={1}
              onKeyDown={handlePositionXKeyDown}
              onPxChange={handlePositionXChange}
              px={elementCenterOffsetXFromPoster(primaryElement.x, primaryElement.width, posterWidth)}
            />
          </Field>

          <Field label="Y from center (cm)">
            <CmBackedPosterPxInput
              centerOffsetSnapMaxAbsPx={1}
              onKeyDown={handlePositionYKeyDown}
              onPxChange={handlePositionYChange}
              px={elementCenterOffsetYFromPoster(primaryElement.y, primaryElement.height, posterHeight)}
            />
          </Field>
        </div>
      </InspectorSectionCard>

      <InspectorSectionCard title="Size">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Width (cm)">
            <CmBackedPosterPxInput
              onKeyDown={handleWidthKeyDown}
              onPxChange={handleWidthChange}
              px={primaryElement.width}
            />
          </Field>

          <Field label="Height (cm)">
            <CmBackedPosterPxInput
              aria-disabled={primaryHeightLocked}
              disabled={primaryHeightLocked}
              onKeyDown={handleHeightKeyDown}
              onPxChange={handleHeightChange}
              px={primaryElement.height}
            />
          </Field>
        </div>

        <RotationSliderField onChange={handleRotationChange} value={primaryElement.rotation} />
      </InspectorSectionCard>

      {hasTypeContent ? (
        <InspectorSectionCard
          highlightRequestId={highlightRequestId}
          onSectionRefChange={onSectionRefChange}
          sectionId="layer-settings"
          title="Layer settings"
        >
          {primaryElement.type === "star-map" && (
            <StarMapFields element={primaryElement} onConfigChange={onConfigChange} />
          )}
          {primaryElement.type === "date" && (
            <DateFields element={primaryElement} onConfigChange={onConfigChange} starMapElements={starMapElements} />
          )}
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
            <CoordinatesFields
              element={primaryElement}
              onConfigChange={onConfigChange}
              starMapElements={starMapElements}
            />
          )}
        </InspectorSectionCard>
      ) : null}

      {primaryElement.type === "star-map" ? (
        <InspectorSectionCard title="Map rings">
          <StarMapRingsListSection
            element={primaryElement}
            onConfigChange={onConfigChange}
            onOpenRing={handleOpenRing}
          />
        </InspectorSectionCard>
      ) : null}

      {primaryElement.type === "image" ? (
        <InspectorSectionCard title="Image">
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
                aria-label="Clear layer selection"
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
              />
            </>
          }
        />
      )}

      {canvasFrameSection ?? layoutSections}
    </>
  );
};
