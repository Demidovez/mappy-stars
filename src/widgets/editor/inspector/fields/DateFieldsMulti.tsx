import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  DATE_FORMATS,
  DATE_TIME_SEPARATOR_OPTIONS,
  formatStarMapDateTime,
  resolveDateSource,
} from "@/shared/lib/star-map-data-source";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";

import { Field } from "../ui/Field";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";
import { pickUniform } from "../utils/pick-uniform";

import { NO_STAR_MAP_VALUE, starMapSourceOptions } from "./star-map-source-options";
import { TextTypographyFields } from "./TextTypographyFields";

import type { DateElement, StarMapElement } from "@/entities/project";

type DateFieldsMultiProps = {
  elements: DateElement[];
  starMapElements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFieldsMulti = ({ elements, onConfigChange, starMapElements }: DateFieldsMultiProps) => {
  const firstElement = elements[0];

  const dateSource = firstElement
    ? resolveDateSource(firstElement, starMapElements)
    : { date: new Date().toISOString().slice(0, 10), time: "00:00" };

  const sourceValues = new Set(elements.map((element) => element.config.starMapSourceElementId));

  const sourceValue =
    sourceValues.size === 1
      ? (elements[0]?.config.starMapSourceElementId ?? starMapElements[0]?.id ?? NO_STAR_MAP_VALUE)
      : null;

  const formatU = pickUniform(elements, (e) => e.config.format);
  const dateTimeSeparatorU = pickUniform(elements, (e) => e.config.dateTimeSeparator ?? "space");
  const showDateU = pickUniform(elements, (e) => e.config.showDate !== false);
  const showTimeU = pickUniform(elements, (e) => e.config.showTime !== false);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const weightU = pickUniform(elements, (e) => e.config.fontWeight);
  const letterSpacingU = pickUniform(elements, (e) => resolveTextLetterSpacingPx(e.config.letterSpacing));
  const lineHeightU = pickUniform(elements, (e) => resolveTextLineHeight(e.config.lineHeight));
  const alignU = pickUniform(elements, (e) => e.config.align);
  const verticalAlignU = pickUniform(elements, (e) => resolveTextVerticalAlign(e.config.verticalAlign));

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const handleSourceChange = useCallback(
    (value: string) =>
      patchAll({
        starMapSourceElementId: value === NO_STAR_MAP_VALUE ? null : value,
      }),
    [patchAll],
  );

  const handleFormatChange = useCallback((value: string) => patchAll({ format: value }), [patchAll]);

  const handleDateTimeSeparatorChange = useCallback(
    (dateTimeSeparator: string) => patchAll({ dateTimeSeparator }),
    [patchAll],
  );

  const handleShowDateChange = useCallback((showDate: boolean) => patchAll({ showDate }), [patchAll]);
  const handleShowTimeChange = useCallback((showTime: boolean) => patchAll({ showTime }), [patchAll]);

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, weightU ?? elements[0]?.config.fontWeight),
    [elements, weightU],
  );

  if (!firstElement) {
    return null;
  }

  return (
    <div className="flex flex-col gap-5">
      <Field label="Source">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleSourceChange}
          options={starMapSourceOptions(starMapElements)}
          value={sourceValue}
        />
      </Field>

      <Field label="Date format">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleFormatChange}
          options={DATE_FORMATS.map((format) => ({
            value: format,
            label: formatStarMapDateTime(dateSource.date, format, dateSource.time),
          }))}
          value={formatU}
        />
      </Field>

      <Field label="Display">
        <div className="flex gap-5">
          <StarMapBoolCheckbox
            checked={showDateU ?? "indeterminate"}
            label="Date"
            onCheckedChange={handleShowDateChange}
          />
          <StarMapBoolCheckbox
            checked={showTimeU ?? "indeterminate"}
            label="Time"
            onCheckedChange={handleShowTimeChange}
          />
        </div>
      </Field>

      <Field label="Date and time separator">
        <SelectFieldMixed
          disabled={showTimeU === false}
          mixedLabel="Various"
          onChange={handleDateTimeSeparatorChange}
          options={DATE_TIME_SEPARATOR_OPTIONS}
          value={dateTimeSeparatorU}
        />
      </Field>

      <TextTypographyFields
        fontFamiliesForWeight={fontU === null ? elements.map((element) => element.config.fontFamily) : undefined}
        onPatch={patchAll}
        resolveRenderWeight={resolveRenderWeight}
        values={{
          align: alignU ?? null,
          color: colorU ?? elements[0]?.config.color ?? "",
          fontFamily: fontU,
          fontSize: sizeU,
          fontWeight: weightU,
          letterSpacing: letterSpacingU,
          lineHeight: lineHeightU,
          verticalAlign: verticalAlignU,
        }}
      />
    </div>
  );
};
