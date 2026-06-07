import { type ChangeEvent, type KeyboardEvent, useCallback } from "react";

import { normalizeStarMapConfig, patchStarMapDimensionsForResize } from "@/shared/api";
import {
  elementCenterOffsetXFromPoster,
  elementCenterOffsetYFromPoster,
  elementLeftFromCenterOffsetX,
  elementTopFromCenterOffsetY,
  handlePosterRoundedPxArrowKey,
} from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, Input as ShadcnInput, Separator } from "@/shared/ui";

import { Field } from "./ui/Field";

import type { EditorElement, StarMapElement } from "@/entities/project";

type InspectorMultiLayoutFieldsProps = {
  elements: EditorElement[];
  posterWidth: number;
  posterHeight: number;
  layerType: EditorElement["type"] | undefined;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  t: (key: string) => string;
};

/** Position, size and rotation controls shared by every non-frame multi-selection. */
export function InspectorMultiLayoutFields({
  elements,
  posterWidth,
  posterHeight,
  layerType,
  onElementChange,
  t,
}: InspectorMultiLayoutFieldsProps) {
  const patchAllLayout = useCallback(
    (patch: Partial<EditorElement>) => {
      for (const el of elements) {
        onElementChange(el.id, patch);
      }
    },
    [onElementChange, elements],
  );

  const uniformNumber = (read: (e: EditorElement) => number) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const centerXU = uniformNumber((e) => elementCenterOffsetXFromPoster(e.x, e.width, posterWidth));
  const centerYU = uniformNumber((e) => elementCenterOffsetYFromPoster(e.y, e.height, posterHeight));
  const wU = uniformNumber((e) => e.width);
  const hU = uniformNumber((e) => e.height);
  const rU = uniformNumber((e) => e.rotation);

  const allSelectedAreCircleStarMaps =
    layerType === "star-map" &&
    (elements as StarMapElement[]).every((e) => normalizeStarMapConfig(e.config).shape === "circle");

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
      if (centerXU == null) {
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
      if (centerYU == null) {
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
      } else {
        patchAllLayout({ width: next });
      }
    },
    [elements, layerType, onElementChange, patchAllLayout],
  );

  const handleWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (wU == null) {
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
      if (layerType === "star-map" && !allSelectedAreCircleStarMaps) {
        for (const el of elements as StarMapElement[]) {
          onElementChange(el.id, patchStarMapDimensionsForResize(el, el.width, nh));
        }
      } else {
        patchAllLayout({ height: nh });
      }
    },
    [allSelectedAreCircleStarMaps, elements, layerType, onElementChange, patchAllLayout],
  );

  const handleHeightKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (allSelectedAreCircleStarMaps || hU == null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => hU,
        applyPx: (next) => {
          if (layerType === "star-map" && !allSelectedAreCircleStarMaps) {
            for (const el of elements as StarMapElement[]) {
              onElementChange(el.id, patchStarMapDimensionsForResize(el, el.width, next));
            }
          } else {
            patchAllLayout({ height: next });
          }
        },
      });
    },
    [allSelectedAreCircleStarMaps, elements, hU, layerType, onElementChange, patchAllLayout],
  );

  const handleRotationChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      patchAllLayout({ rotation: Number(event.target.value) });
    },
    [patchAllLayout],
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-4 px-4">
        <Field label={t("positionX")}>
          <CmBackedPosterPxInput
            centerOffsetSnapMaxAbsPx={1}
            px={centerXU}
            mixedPlaceholder={centerXU == null ? t("inspectorMixedValues") : undefined}
            onPxChange={handlePositionXChange}
            onKeyDown={handlePositionXKeyDown}
          />
        </Field>
        <Field label={t("positionY")}>
          <CmBackedPosterPxInput
            centerOffsetSnapMaxAbsPx={1}
            px={centerYU}
            mixedPlaceholder={centerYU == null ? t("inspectorMixedValues") : undefined}
            onPxChange={handlePositionYChange}
            onKeyDown={handlePositionYKeyDown}
          />
        </Field>
      </div>

      <Separator />

      <div className="grid grid-cols-2 gap-4 px-4">
        <Field label={t("width")}>
          <CmBackedPosterPxInput
            px={wU}
            mixedPlaceholder={wU == null ? t("inspectorMixedValues") : undefined}
            onPxChange={handleWidthChange}
            onKeyDown={handleWidthKeyDown}
          />
        </Field>
        <Field label={t("height")}>
          <CmBackedPosterPxInput
            px={hU}
            mixedPlaceholder={hU == null ? t("inspectorMixedValues") : undefined}
            disabled={allSelectedAreCircleStarMaps}
            aria-disabled={allSelectedAreCircleStarMaps}
            onPxChange={handleHeightChange}
            onKeyDown={handleHeightKeyDown}
          />
        </Field>
      </div>

      <Separator />

      <div className="flex flex-col gap-4 px-4">
        <Field label={t("rotation")}>
          <ShadcnInput
            type="number"
            value={rU ?? ""}
            placeholder={rU == null ? t("inspectorMixedValues") : undefined}
            onChange={handleRotationChange}
          />
        </Field>
      </div>
    </>
  );
}
