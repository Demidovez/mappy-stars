import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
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
  const { t } = useLocale();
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
      <Field label={t("textField")}>
        <Textarea
          onChange={handleTextChange}
          placeholder={textU === null ? t("inspectorMixedValues") : undefined}
          rows={4}
          value={textU ?? ""}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleColorChange}
          value={colorU ?? elements[0]?.config.color ?? ""}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          onChange={handleFontFamilyChange}
          placeholder={fontU === null ? t("inspectorMixedValues") : undefined}
          value={fontU ?? ""}
        />
      </Field>

      <Field label={t("fontSize")}>
        <CmBackedPosterPxInput
          mixedPlaceholder={sizeU === null ? t("inspectorMixedValues") : undefined}
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={sizeU}
          pxRounding="font"
        />
      </Field>

      <Field label={t("align")}>
        <SelectFieldMixed
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleAlignChange}
          options={[
            { value: "left", label: t("left") },
            { value: "center", label: t("center") },
            { value: "right", label: t("right") },
          ]}
          value={alignU}
        />
      </Field>
    </div>
  );
};
