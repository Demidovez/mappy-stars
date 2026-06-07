import { ArrowLeftIcon } from "lucide-react";
import { type KeyboardEvent, type ChangeEvent, useCallback } from "react";

import { normalizeStarMapConfig, patchStarMapDimensionsForResize } from "@/shared/api";
import {
  elementCenterOffsetXFromPoster,
  elementCenterOffsetYFromPoster,
  elementLeftFromCenterOffsetX,
  elementTopFromCenterOffsetY,
  handlePosterRoundedPxArrowKey,
} from "@/shared/lib/poster-dimension-cm";
import { Button, CmBackedPosterPxInput, Input as ShadcnInput, Separator } from "@/shared/ui";

import { CanvasFrameFields } from "./fields/CanvasFrameFields";
import { CoordinatesFields } from "./fields/CoordinatesFields";
import { DateFields } from "./fields/DateFields";
import { DividerFields } from "./fields/DividerFields";
import { ImageFields } from "./fields/ImageFields";
import { StarMapFields } from "./fields/StarMapFields";
import { TextFields } from "./fields/TextFields";
import { InspectorLayerActionsMenu } from "./InspectorLayerActionsMenu";
import { StarMapRingDetailPanel } from "./rings/StarMapRingDetailPanel";
import { StarMapRingsListSection } from "./rings/StarMapRingsListSection";
import { Field } from "./ui/Field";

import type { EditorElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api";

type InspectorSingleSelectionBlockProps = {
  primaryElement: EditorElement;
  posterWidth: number;
  posterHeight: number;
  user: ApiUser | null;
  t: (key: string) => string;
  mapRingFrameEditor: { elementId: string; frameId: string } | null;
  onMapRingFrameEditorChange: (next: { elementId: string; frameId: string } | null) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onClearSelection: () => void;
  onDuplicateLayer: (elementId: string) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onOpenLayerRename: (payload: { elementId: string; draft: string }) => void;
};

export function InspectorSingleSelectionBlock({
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
}: InspectorSingleSelectionBlockProps) {
  const ringDetailFrame =
    primaryElement.type === "star-map" && mapRingFrameEditor?.elementId === primaryElement.id
      ? normalizeStarMapConfig(primaryElement.config).mapRingFrames.find((f) => f.id === mapRingFrameEditor.frameId)
      : undefined;

  const primaryIsCircleStarMap =
    primaryElement.type === "star-map" && normalizeStarMapConfig(primaryElement.config).shape === "circle";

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
      } else {
        onElementChange(primaryElement.id, {
          width: next,
        });
      }
    },
    [onElementChange, primaryElement, primaryIsCircleStarMap],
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
          } else {
            onElementChange(primaryElement.id, {
              width: next,
            });
          }
        },
      });
    },
    [onElementChange, primaryElement, primaryIsCircleStarMap],
  );

  const handleHeightChange = useCallback(
    (nh: number) => {
      if (primaryElement.type === "star-map" && !primaryIsCircleStarMap) {
        onElementChange(primaryElement.id, patchStarMapDimensionsForResize(primaryElement, primaryElement.width, nh));
      } else {
        onElementChange(primaryElement.id, {
          height: nh,
        });
      }
    },
    [onElementChange, primaryElement, primaryIsCircleStarMap],
  );

  const handleHeightKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (primaryIsCircleStarMap) {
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
    [onElementChange, primaryElement, primaryIsCircleStarMap],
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
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
        <StarMapRingDetailPanel
          element={primaryElement}
          frame={ringDetailFrame}
          onConfigChange={onConfigChange}
          onBack={handleBack}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 px-4">
        <div className="flex min-h-8 min-w-0 items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-8 shrink-0"
            aria-label={t("inspectorClearSelectionAria")}
            onClick={handleClearSelection}
          >
            <ArrowLeftIcon className="size-4" aria-hidden />
          </Button>
          <h3 className="min-w-0 flex-1 truncate font-semibold leading-none text-foreground">{primaryElement.name}</h3>
          <InspectorLayerActionsMenu
            element={primaryElement}
            t={t}
            onDuplicateLayer={onDuplicateLayer}
            onRemoveLayer={onRemoveLayer}
            onToggleLayerVisibility={onToggleLayerVisibility}
            onOpenLayerRename={onOpenLayerRename}
          />
        </div>

        {primaryElement.type !== "canvas-frame" ? (
          <div className="grid grid-cols-2 gap-4">
            <Field label={t("positionX")}>
              <CmBackedPosterPxInput
                centerOffsetSnapMaxAbsPx={1}
                px={elementCenterOffsetXFromPoster(primaryElement.x, primaryElement.width, posterWidth)}
                onPxChange={handlePositionXChange}
                onKeyDown={handlePositionXKeyDown}
              />
            </Field>

            <Field label={t("positionY")}>
              <CmBackedPosterPxInput
                centerOffsetSnapMaxAbsPx={1}
                px={elementCenterOffsetYFromPoster(primaryElement.y, primaryElement.height, posterHeight)}
                onPxChange={handlePositionYChange}
                onKeyDown={handlePositionYKeyDown}
              />
            </Field>
          </div>
        ) : null}
      </div>

      {primaryElement.type !== "canvas-frame" ? (
        <>
          <Separator />

          <div className="flex flex-col gap-4 px-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label={t("width")}>
                <CmBackedPosterPxInput
                  px={primaryElement.width}
                  onPxChange={handleWidthChange}
                  onKeyDown={handleWidthKeyDown}
                />
              </Field>

              <Field label={t("height")}>
                <CmBackedPosterPxInput
                  px={primaryElement.height}
                  disabled={primaryIsCircleStarMap}
                  aria-disabled={primaryIsCircleStarMap}
                  onPxChange={handleHeightChange}
                  onKeyDown={handleHeightKeyDown}
                />
              </Field>
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-4 px-4">
            <Field label={t("rotation")}>
              <ShadcnInput type="number" value={primaryElement.rotation} onChange={handleRotationChange} />
            </Field>

            {primaryElement.type === "star-map" && (
              <>
                <StarMapFields element={primaryElement} onConfigChange={onConfigChange} />
                <StarMapRingsListSection
                  element={primaryElement}
                  onConfigChange={onConfigChange}
                  onOpenRing={handleOpenRing}
                />
              </>
            )}
            {primaryElement.type === "date" && <DateFields element={primaryElement} onConfigChange={onConfigChange} />}
            {primaryElement.type === "divider" && (
              <DividerFields element={primaryElement} onConfigChange={onConfigChange} />
            )}
            {primaryElement.type === "text" && <TextFields element={primaryElement} onConfigChange={onConfigChange} />}
            {primaryElement.type === "coordinates" && (
              <CoordinatesFields element={primaryElement} onConfigChange={onConfigChange} />
            )}
          </div>

          {primaryElement.type === "image" ? (
            <>
              <Separator />
              <div className="flex flex-col gap-4 px-4">
                <ImageFields element={primaryElement} user={user} onConfigChange={onConfigChange} />
              </div>
            </>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col gap-4 px-4">
          <CanvasFrameFields element={primaryElement} onConfigChange={onConfigChange} />
        </div>
      )}
    </div>
  );
}
