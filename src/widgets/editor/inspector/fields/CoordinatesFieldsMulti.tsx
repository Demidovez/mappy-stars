import { useCallback } from "react";

import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { pickUniform } from "../utils/pick-uniform";

import type { CoordinatesElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CoordinatesFieldsMultiProps = {
  elements: CoordinatesElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CoordinatesFieldsMulti = ({ elements, onConfigChange }: CoordinatesFieldsMultiProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [onConfigChange, elements],
  );

  const latU = pickUniform(elements, (e) => e.config.lat);
  const lonU = pickUniform(elements, (e) => e.config.lon);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const alignU = pickUniform(elements, (e) => e.config.align);

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lat: Number(event.target.value) }),
    [patchAll],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lon: Number(event.target.value) }),
    [patchAll],
  );

  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);
  const handleFontFamilyChange = useCallback((fontFamily: string) => patchAll({ fontFamily }), [patchAll]);

  const handleFontSizePxChange = useCallback(
    (nextPx: number) => patchAll({ fontSize: Math.max(1, nextPx) }),
    [patchAll],
  );

  const handleFontSizeKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (sizeU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => sizeU,
        applyPx: (nextPx) => patchAll({ fontSize: Math.max(1, nextPx) }),
        minPx: 1,
      });
    },
    [patchAll, sizeU],
  );

  const handleAlignChange = useCallback((value: string) => patchAll({ align: value }), [patchAll]);

  return (
    <div className="flex flex-col gap-3">
      <Field label="Latitude">
        <ShadcnInput
          onChange={handleLatChange}
          placeholder={latU === null ? "Various" : undefined}
          step="any"
          type="number"
          value={latU ?? ""}
        />
      </Field>

      <Field label="Longitude">
        <ShadcnInput
          onChange={handleLonChange}
          placeholder={lonU === null ? "Various" : undefined}
          step="any"
          type="number"
          value={lonU ?? ""}
        />
      </Field>

      <Field label="Text color">
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleColorChange}
          value={colorU ?? elements[0]?.config.color ?? ""}
        />
      </Field>

      <Field label="Font family">
        <FontFamilyCombobox
          mixedPlaceholder={fontU === null ? "Various" : undefined}
          onChange={handleFontFamilyChange}
          value={fontU}
        />
      </Field>

      <Field label="Font size (cm)">
        <CmBackedPosterPxInput
          mixedPlaceholder={sizeU === null ? "Various" : undefined}
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={sizeU}
          pxRounding="font"
        />
      </Field>

      <Field label="Alignment">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleAlignChange}
          options={[
            { value: "left", label: "Left" },
            { value: "center", label: "Center" },
            { value: "right", label: "Right" },
          ]}
          value={alignU}
        />
      </Field>
    </div>
  );
};
