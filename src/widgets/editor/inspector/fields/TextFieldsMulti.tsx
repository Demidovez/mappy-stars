import { useCallback } from "react";

import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput, Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { pickUniform } from "../utils/pick-uniform";

import type { TextElement } from "@/entities/project";

type TextFieldsMultiProps = {
  elements: TextElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const TextFieldsMulti = ({ elements, onConfigChange }: TextFieldsMultiProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const textU = pickUniform(elements, (e) => e.config.text);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const alignU = pickUniform(elements, (e) => e.config.align);

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => patchAll({ text: event.target.value }),
    [patchAll],
  );

  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);

  const handleFontFamilyChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ fontFamily: event.target.value }),
    [patchAll],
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

  const handleAlignChange = useCallback((value: string) => patchAll({ align: value }), [patchAll]);

  return (
    <div className="flex flex-col gap-3">
      <Field label="Text">
        <Textarea
          onChange={handleTextChange}
          placeholder={textU === null ? "Various" : undefined}
          rows={4}
          value={textU ?? ""}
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
        <ShadcnInput
          onChange={handleFontFamilyChange}
          placeholder={fontU === null ? "Various" : undefined}
          value={fontU ?? ""}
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
