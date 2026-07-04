import { useCallback } from "react";

import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";

import type { CanvasFrameElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CanvasFrameFieldsProps = {
  element: CanvasFrameElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CanvasFrameFields = ({ element, onConfigChange }: CanvasFrameFieldsProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleColorChange = useCallback(
    (next: string) => {
      trackUmamiEvent("canvas_frame_edit");
      onConfigChange(element.id, { color: next });
    },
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
      <Field label="Frame color">
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={element.config.color} />
      </Field>

      <Field label="Stroke width (cm)">
        <CmBackedPosterPxInput
          onKeyDown={handleStrokeWidthKeyDown}
          onPxChange={handleStrokeWidthPxChange}
          px={element.config.strokeWidth}
        />
      </Field>

      <Field label="Inset from edge (cm)">
        <CmBackedPosterPxInput
          onKeyDown={handleInsetKeyDown}
          onPxChange={handleInsetPxChange}
          px={element.config.inset}
        />
      </Field>

      <Field label="Corner radius (cm)">
        <CmBackedPosterPxInput
          onKeyDown={handleBorderRadiusKeyDown}
          onPxChange={handleBorderRadiusPxChange}
          px={element.config.borderRadius}
        />
      </Field>
    </div>
  );
};
