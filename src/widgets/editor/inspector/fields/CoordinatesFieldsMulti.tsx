import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";

import type { CoordinatesElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CoordinatesFieldsMultiProps = {
  elements: CoordinatesElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function CoordinatesFieldsMulti({ elements, onConfigChange }: CoordinatesFieldsMultiProps) {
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

  const pickStr = (read: (e: CoordinatesElement) => string) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: CoordinatesElement) => number) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const latU = pickNum((e) => e.config.lat);
  const lonU = pickNum((e) => e.config.lon);
  const colorU = pickStr((e) => e.config.color);
  const fontU = pickStr((e) => e.config.fontFamily);
  const sizeU = pickNum((e) => e.config.fontSize);
  const alignU = pickStr((e) => e.config.align);

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lat: Number(event.target.value) }),
    [patchAll],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lon: Number(event.target.value) }),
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
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (sizeU == null) {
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
      <Field label={t("latField")}>
        <ShadcnInput
          type="number"
          step="any"
          value={latU ?? ""}
          placeholder={latU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleLatChange}
        />
      </Field>

      <Field label={t("lonField")}>
        <ShadcnInput
          type="number"
          step="any"
          value={lonU ?? ""}
          placeholder={lonU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleLonChange}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={handleColorChange}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={fontU ?? ""}
          placeholder={fontU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleFontFamilyChange}
        />
      </Field>

      <Field label={t("fontSize")}>
        <CmBackedPosterPxInput
          px={sizeU}
          pxRounding="font"
          mixedPlaceholder={sizeU == null ? t("inspectorMixedValues") : undefined}
          onPxChange={handleFontSizePxChange}
          onKeyDown={handleFontSizeKeyDown}
        />
      </Field>

      <Field label={t("align")}>
        <SelectFieldMixed
          value={alignU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleAlignChange}
          options={[
            { value: "left", label: t("left") },
            { value: "center", label: t("center") },
            { value: "right", label: t("right") },
          ]}
        />
      </Field>
    </div>
  );
}
