import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";

import type { CanvasFrameElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CanvasFrameFieldsMultiProps = {
  elements: CanvasFrameElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function CanvasFrameFieldsMulti({ elements, onConfigChange }: CanvasFrameFieldsMultiProps) {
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

  const pickStr = (read: (e: CanvasFrameElement) => string) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: CanvasFrameElement) => number) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const colorU = pickStr((e) => e.config.color);
  const strokeU = pickNum((e) => e.config.strokeWidth);
  const insetU = pickNum((e) => e.config.inset);
  const radiusU = pickNum((e) => e.config.borderRadius);
  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => patchAll({ strokeWidth: Math.max(1, nextPx) }),
    [patchAll],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (strokeU == null) {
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
      if (insetU == null) {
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
      if (radiusU == null) {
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
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={handleColorChange}
        />
      </Field>

      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("frameStrokeWidth")}>
        <CmBackedPosterPxInput
          px={strokeU}
          mixedPlaceholder={strokeU == null ? t("inspectorMixedValues") : undefined}
          onPxChange={handleStrokeWidthPxChange}
          onKeyDown={handleStrokeWidthKeyDown}
        />
      </Field>

      <Field label={t("frameInset")}>
        <CmBackedPosterPxInput
          px={insetU}
          mixedPlaceholder={insetU == null ? t("inspectorMixedValues") : undefined}
          onPxChange={handleInsetPxChange}
          onKeyDown={handleInsetKeyDown}
        />
      </Field>

      <Field label={t("frameCornerRadius")}>
        <CmBackedPosterPxInput
          px={radiusU}
          mixedPlaceholder={radiusU == null ? t("inspectorMixedValues") : undefined}
          onPxChange={handleBorderRadiusPxChange}
          onKeyDown={handleBorderRadiusKeyDown}
        />
      </Field>
    </div>
  );
}
