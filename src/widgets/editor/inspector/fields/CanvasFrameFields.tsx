import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";

import type { CanvasFrameElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CanvasFrameFieldsProps = {
  element: CanvasFrameElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function CanvasFrameFields({ element, onConfigChange }: CanvasFrameFieldsProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleColorChange = useCallback(
    (next: string) => onConfigChange(element.id, { color: next }),
    [onConfigChange, element.id],
  );

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { strokeWidth: Math.max(1, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.strokeWidth,
        applyPx: (nextPx) => onConfigChange(element.id, { strokeWidth: Math.max(1, nextPx) }),
        minPx: 1,
      }),
    [onConfigChange, element.id, element.config.strokeWidth],
  );

  const handleInsetPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { inset: Math.max(0, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleInsetKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.inset,
        applyPx: (nextPx) => onConfigChange(element.id, { inset: Math.max(0, nextPx) }),
        minPx: 0,
      }),
    [onConfigChange, element.id, element.config.inset],
  );

  const handleBorderRadiusPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { borderRadius: Math.max(0, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleBorderRadiusKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.borderRadius,
        applyPx: (nextPx) => onConfigChange(element.id, { borderRadius: Math.max(0, nextPx) }),
        minPx: 0,
      }),
    [onConfigChange, element.id, element.config.borderRadius],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("frameColor")}>
        <ColorInput {...colorPickerSessionProps} value={element.config.color} onChange={handleColorChange} />
      </Field>

      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("frameStrokeWidth")}>
        <CmBackedPosterPxInput
          px={element.config.strokeWidth}
          onPxChange={handleStrokeWidthPxChange}
          onKeyDown={handleStrokeWidthKeyDown}
        />
      </Field>

      <Field label={t("frameInset")}>
        <CmBackedPosterPxInput
          px={element.config.inset}
          onPxChange={handleInsetPxChange}
          onKeyDown={handleInsetKeyDown}
        />
      </Field>

      <Field label={t("frameCornerRadius")}>
        <CmBackedPosterPxInput
          px={element.config.borderRadius}
          onPxChange={handleBorderRadiusPxChange}
          onKeyDown={handleBorderRadiusKeyDown}
        />
      </Field>
    </div>
  );
}
