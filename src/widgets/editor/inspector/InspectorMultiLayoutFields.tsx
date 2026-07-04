import { type ChangeEvent, type KeyboardEvent, useCallback, useMemo } from "react";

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
import { CmBackedPosterPxInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "./ui/Field";

import type { DividerElement, EditorElement, StarMapElement } from "@/entities/project";

type InspectorMultiLayoutFieldsProps = {
  elements: EditorElement[];
  layerType: EditorElement["type"] | undefined;
  posterHeight: number;
  posterWidth: number;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
};

const useInspectorMultiLayoutFieldGroups = ({
  elements,
  posterWidth,
  posterHeight,
  layerType,
  onElementChange,
}: InspectorMultiLayoutFieldsProps) => {
  const patchAllLayout = useCallback(
    (patch: Partial<EditorElement>) => {
      for (const el of elements) {
        onElementChange(el.id, patch);
      }
    },
    [onElementChange, elements],
  );

  const uniformNumber = useCallback(
    (read: (e: EditorElement) => number) => {
      const first = elements[0];

      if (first === undefined) {
        return null;
      }

      const v0 = read(first);

      return elements.every((e) => read(e) === v0) ? v0 : null;
    },
    [elements],
  );

  const centerXU = uniformNumber((e) => elementCenterOffsetXFromPoster(e.x, e.width, posterWidth));
  const centerYU = uniformNumber((e) => elementCenterOffsetYFromPoster(e.y, e.height, posterHeight));
  const wU = uniformNumber((e) => e.width);
  const hU = uniformNumber((e) => e.height);
  const rU = uniformNumber((e) => e.rotation);

  const allSelectedAreCircleStarMaps =
    layerType === "star-map" &&
    (elements as StarMapElement[]).every((e) => normalizeStarMapConfig(e.config).shape === "circle");

  const allSelectedAreCustomShapeDividers =
    layerType === "divider" && (elements as DividerElement[]).every((e) => isDividerCustomShapeType(e.config.type));

  const heightLocked = allSelectedAreCircleStarMaps || allSelectedAreCustomShapeDividers;

  const handlePositionXChange = useCallback(
    (dxPx: number) => {
      for (const el of elements) {
        onElementChange(el.id, {
          x: elementLeftFromCenterOffsetX(dxPx, el.width, posterWidth),
        });
      }
    },
    [elements, onElementChange, posterWidth],
  );

  const handlePositionXKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (centerXU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => centerXU,
        applyPx: (nextDxPx) => {
          for (const el of elements) {
            onElementChange(el.id, {
              x: elementLeftFromCenterOffsetX(nextDxPx, el.width, posterWidth),
            });
          }
        },
      });
    },
    [centerXU, elements, onElementChange, posterWidth],
  );

  const handlePositionYChange = useCallback(
    (dyPx: number) => {
      for (const el of elements) {
        onElementChange(el.id, {
          y: elementTopFromCenterOffsetY(dyPx, el.height, posterHeight),
        });
      }
    },
    [elements, onElementChange, posterHeight],
  );

  const handlePositionYKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (centerYU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => centerYU,
        applyPx: (nextDyPx) => {
          for (const el of elements) {
            onElementChange(el.id, {
              y: elementTopFromCenterOffsetY(nextDyPx, el.height, posterHeight),
            });
          }
        },
      });
    },
    [centerYU, elements, onElementChange, posterHeight],
  );

  const handleWidthChange = useCallback(
    (next: number) => {
      if (layerType === "star-map") {
        for (const el of elements as StarMapElement[]) {
          onElementChange(
            el.id,
            patchStarMapDimensionsForResize(
              el,
              next,
              normalizeStarMapConfig(el.config).shape === "circle" ? next : el.height,
            ),
          );
        }
      } else if (layerType === "divider") {
        for (const el of elements as DividerElement[]) {
          if (isDividerCustomShapeType(el.config.type)) {
            onElementChange(
              el.id,
              dividerSizeForCustomShapeWidth(next, coerceDividerCustomShape(el.config.customShape)),
            );
          } else {
            onElementChange(el.id, { width: next });
          }
        }
      } else {
        patchAllLayout({ width: next });
      }
    },
    [elements, layerType, onElementChange, patchAllLayout],
  );

  const handleWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (wU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => wU,
        applyPx: (next) => {
          if (layerType === "star-map") {
            for (const el of elements as StarMapElement[]) {
              onElementChange(
                el.id,
                patchStarMapDimensionsForResize(
                  el,
                  next,
                  normalizeStarMapConfig(el.config).shape === "circle" ? next : el.height,
                ),
              );
            }
          } else if (layerType === "divider") {
            for (const el of elements as DividerElement[]) {
              if (isDividerCustomShapeType(el.config.type)) {
                onElementChange(
                  el.id,
                  dividerSizeForCustomShapeWidth(next, coerceDividerCustomShape(el.config.customShape)),
                );
              } else {
                onElementChange(el.id, { width: next });
              }
            }
          } else {
            patchAllLayout({ width: next });
          }
        },
      });
    },
    [elements, layerType, onElementChange, patchAllLayout, wU],
  );

  const handleHeightChange = useCallback(
    (nh: number) => {
      if (heightLocked) {
        return;
      }

      if (layerType === "star-map") {
        for (const el of elements as StarMapElement[]) {
          onElementChange(el.id, patchStarMapDimensionsForResize(el, el.width, nh));
        }
      } else {
        patchAllLayout({ height: nh });
      }
    },
    [elements, heightLocked, layerType, onElementChange, patchAllLayout],
  );

  const handleHeightKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (heightLocked || hU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => hU,
        applyPx: (next) => {
          if (layerType === "star-map") {
            for (const el of elements as StarMapElement[]) {
              onElementChange(el.id, patchStarMapDimensionsForResize(el, el.width, next));
            }
          } else {
            patchAllLayout({ height: next });
          }
        },
      });
    },
    [heightLocked, elements, hU, layerType, onElementChange, patchAllLayout],
  );

  const handleRotationChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      patchAllLayout({ rotation: Number(event.target.value) });
    },
    [patchAllLayout],
  );

  return useMemo(
    () => ({
      positionFields: (
        <div className="grid grid-cols-2 gap-4">
          <Field label="X from center (cm)">
            <CmBackedPosterPxInput
              centerOffsetSnapMaxAbsPx={1}
              mixedPlaceholder={centerXU === null ? "Various" : undefined}
              onKeyDown={handlePositionXKeyDown}
              onPxChange={handlePositionXChange}
              px={centerXU}
            />
          </Field>
          <Field label="Y from center (cm)">
            <CmBackedPosterPxInput
              centerOffsetSnapMaxAbsPx={1}
              mixedPlaceholder={centerYU === null ? "Various" : undefined}
              onKeyDown={handlePositionYKeyDown}
              onPxChange={handlePositionYChange}
              px={centerYU}
            />
          </Field>
        </div>
      ),
      rotationField: (
        <Field label="Rotation (°)">
          <ShadcnInput
            onChange={handleRotationChange}
            placeholder={rU === null ? "Various" : undefined}
            type="number"
            value={rU ?? ""}
          />
        </Field>
      ),
      sizeFields: (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Width (cm)">
            <CmBackedPosterPxInput
              mixedPlaceholder={wU === null ? "Various" : undefined}
              onKeyDown={handleWidthKeyDown}
              onPxChange={handleWidthChange}
              px={wU}
            />
          </Field>
          <Field label="Height (cm)">
            <CmBackedPosterPxInput
              aria-disabled={heightLocked}
              disabled={heightLocked}
              mixedPlaceholder={hU === null ? "Various" : undefined}
              onKeyDown={handleHeightKeyDown}
              onPxChange={handleHeightChange}
              px={hU}
            />
          </Field>
        </div>
      ),
    }),
    [
      heightLocked,
      centerXU,
      centerYU,
      hU,
      handleHeightChange,
      handleHeightKeyDown,
      handlePositionXChange,
      handlePositionXKeyDown,
      handlePositionYChange,
      handlePositionYKeyDown,
      handleRotationChange,
      handleWidthChange,
      handleWidthKeyDown,
      rU,
      wU,
    ],
  );
};

export { useInspectorMultiLayoutFieldGroups };
