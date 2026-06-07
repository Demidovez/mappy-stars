import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { pickUniform } from "../utils/pick-uniform";

import type { CanvasFrameElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CanvasFrameFieldsMultiProps = {
  elements: CanvasFrameElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CanvasFrameFieldsMulti = ({ elements, onConfigChange }: CanvasFrameFieldsMultiProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [onConfigChange, elements],
  );

  const colorU = pickUniform(elements, (e) => e.config.color);
  const strokeU = pickUniform(elements, (e) => e.config.strokeWidth);
  const insetU = pickUniform(elements, (e) => e.config.inset);
  const radiusU = pickUniform(elements, (e) => e.config.borderRadius);
  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => patchAll({ strokeWidth: Math.max(1, nextPx) }),
    [patchAll],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (strokeU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => strokeU,
        applyPx: (nextPx) => patchAll({ strokeWidth: Math.max(1, nextPx) }),
        minPx: 1,
      });
    },
    [patchAll, strokeU],
  );

  const handleInsetPxChange = useCallback((nextPx: number) => patchAll({ inset: Math.max(0, nextPx) }), [patchAll]);

  const handleInsetKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (insetU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => insetU,
        applyPx: (nextPx) => patchAll({ inset: Math.max(0, nextPx) }),
        minPx: 0,
      });
    },
    [patchAll, insetU],
  );

  const handleBorderRadiusPxChange = useCallback(
    (nextPx: number) => patchAll({ borderRadius: Math.max(0, nextPx) }),
    [patchAll],
  );

  const handleBorderRadiusKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (radiusU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => radiusU,
        applyPx: (nextPx) => patchAll({ borderRadius: Math.max(0, nextPx) }),
        minPx: 0,
      });
    },
    [patchAll, radiusU],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("frameColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleColorChange}
          value={colorU ?? elements[0]?.config.color ?? ""}
        />
      </Field>

      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

      <Field label={t("frameStrokeWidth")}>
        <CmBackedPosterPxInput
          mixedPlaceholder={strokeU === null ? t("inspectorMixedValues") : undefined}
          onKeyDown={handleStrokeWidthKeyDown}
          onPxChange={handleStrokeWidthPxChange}
          px={strokeU}
        />
      </Field>

      <Field label={t("frameInset")}>
        <CmBackedPosterPxInput
          mixedPlaceholder={insetU === null ? t("inspectorMixedValues") : undefined}
          onKeyDown={handleInsetKeyDown}
          onPxChange={handleInsetPxChange}
          px={insetU}
        />
      </Field>

      <Field label={t("frameCornerRadius")}>
        <CmBackedPosterPxInput
          mixedPlaceholder={radiusU === null ? t("inspectorMixedValues") : undefined}
          onKeyDown={handleBorderRadiusKeyDown}
          onPxChange={handleBorderRadiusPxChange}
          px={radiusU}
        />
      </Field>
    </div>
  );
};
