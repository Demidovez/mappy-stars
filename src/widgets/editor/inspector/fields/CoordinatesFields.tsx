import { useCallback } from "react";

import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";

import type { CoordinatesElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CoordinatesFieldsProps = {
  element: CoordinatesElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CoordinatesFields = ({ element, onConfigChange }: CoordinatesFieldsProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleBlur = useCallback(() => {
    trackUmamiEvent("coordinates_layer_edit");
  }, []);

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { lat: Number(event.target.value) }),
    [onConfigChange, element.id],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { lon: Number(event.target.value) }),
    [onConfigChange, element.id],
  );

  const handleColorChange = useCallback(
    (next: string) => onConfigChange(element.id, { color: next }),
    [onConfigChange, element.id],
  );

  const handleColorPickerDismiss = useCallback(() => {
    colorPickerSessionProps.onPickerDismiss?.();
    handleBlur();
  }, [colorPickerSessionProps, handleBlur]);

  const handleFontFamilyChange = useCallback(
    (fontFamily: string) => onConfigChange(element.id, { fontFamily }),
    [onConfigChange, element.id],
  );

  const handleFontSizePxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { fontSize: Math.max(1, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleFontSizeKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.fontSize,
        applyPx: (nextPx) => onConfigChange(element.id, { fontSize: Math.max(1, nextPx) }),
        minPx: 1,
      }),
    [onConfigChange, element.id, element.config.fontSize],
  );

  const handleAlignChange = useCallback(
    (value: string) => onConfigChange(element.id, { align: value }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Latitude">
        <ShadcnInput
          onBlur={handleBlur}
          onChange={handleLatChange}
          step="any"
          type="number"
          value={element.config.lat}
        />
      </Field>

      <Field label="Longitude">
        <ShadcnInput
          onBlur={handleBlur}
          onChange={handleLonChange}
          step="any"
          type="number"
          value={element.config.lon}
        />
      </Field>

      <Field label="Text color">
        <ColorInput
          {...colorPickerSessionProps}
          onBlur={handleBlur}
          onChange={handleColorChange}
          onPickerDismiss={handleColorPickerDismiss}
          value={element.config.color}
        />
      </Field>

      <Field label="Font family">
        <FontFamilyCombobox onBlur={handleBlur} onChange={handleFontFamilyChange} value={element.config.fontFamily} />
      </Field>

      <Field label="Font size (cm)">
        <CmBackedPosterPxInput
          onBlur={handleBlur}
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={element.config.fontSize}
          pxRounding="font"
        />
      </Field>

      <Field label="Alignment">
        <SelectField
          onBlur={handleBlur}
          onChange={handleAlignChange}
          options={[
            { value: "left", label: "Left" },
            { value: "center", label: "Center" },
            { value: "right", label: "Right" },
          ]}
          value={element.config.align}
        />
      </Field>
    </div>
  );
};
