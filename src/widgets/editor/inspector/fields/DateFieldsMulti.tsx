import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { FontWeightSelect } from "../ui/FontWeightSelect";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { pickUniform } from "../utils/pick-uniform";

import type { DateElement } from "@/entities/project";

type DateFieldsMultiProps = {
  elements: DateElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFieldsMulti = ({ elements, onConfigChange }: DateFieldsMultiProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const dateU = pickUniform(elements, (e) => e.config.date);
  const formatU = pickUniform(elements, (e) => e.config.format);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const weightU = pickUniform(elements, (e) => e.config.fontWeight);

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ date: event.target.value }),
    [patchAll],
  );

  const handleFormatChange = useCallback((value: string) => patchAll({ format: value }), [patchAll]);
  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);

  const handleFontFamilyChange = useCallback(
    (fontFamily: string) => {
      const referenceWeight = weightU ?? elements[0]?.config.fontWeight;

      patchAll({
        fontFamily,
        fontWeight: snapGoogleFontWeight(fontFamily, referenceWeight),
      });
    },
    [elements, patchAll, weightU],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, weightU ?? elements[0]?.config.fontWeight),
    [elements, weightU],
  );

  const handleFontSizePxChange = useCallback(
    (nextPx: number) => patchAll({ fontSize: Math.max(1, nextPx) }),
    [patchAll],
  );

  const handleFontSizeKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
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

  const handleFontWeightChange = useCallback((fontWeight: number) => patchAll({ fontWeight }), [patchAll]);

  return (
    <div className="flex flex-col gap-3">
      <Field label="Date">
        <ShadcnInput
          onChange={handleDateChange}
          placeholder={dateU === null ? "Various" : undefined}
          type="date"
          value={dateU ?? ""}
        />
      </Field>

      <Field label="Date format">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleFormatChange}
          options={[
            { value: "long", label: "Long" },
            { value: "short", label: "Short" },
            { value: "numeric", label: "Numeric" },
          ]}
          value={formatU}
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
          resolveRenderWeight={resolveRenderWeight}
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

      <Field label="Font weight">
        <FontWeightSelect
          fontFamilies={fontU === null ? elements.map((element) => element.config.fontFamily) : undefined}
          fontFamily={fontU}
          mixedPlaceholder={weightU === null ? "Various" : undefined}
          onChange={handleFontWeightChange}
          value={weightU}
        />
      </Field>
    </div>
  );
};
