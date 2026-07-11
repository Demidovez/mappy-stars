import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  DATE_FORMATS,
  DATE_TIME_SEPARATOR_OPTIONS,
  formatStarMapDateTime,
  resolveDateSource,
} from "@/shared/lib/star-map-data-source";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";

import { NO_STAR_MAP_VALUE, starMapSourceOptions } from "./star-map-source-options";
import { singleTypographyValues, TextTypographyFields } from "./TextTypographyFields";

import type { DateElement, StarMapElement } from "@/entities/project";

type DateFieldsProps = {
  element: DateElement;
  starMapElements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFields = ({ element, onConfigChange, starMapElements }: DateFieldsProps) => {
  const dateSource = resolveDateSource(element, starMapElements);

  const handleBlur = useCallback(() => {
    trackUmamiEvent("date_layer_edit");
  }, []);

  const handlePatch = useCallback(
    (patch: Record<string, unknown>) => onConfigChange(element.id, patch),
    [onConfigChange, element.id],
  );

  const handleSourceChange = useCallback(
    (value: string) =>
      handlePatch({
        starMapSourceElementId: value === NO_STAR_MAP_VALUE ? null : value,
      }),
    [handlePatch],
  );

  const handleFormatChange = useCallback((value: string) => handlePatch({ format: value }), [handlePatch]);

  const handleDateTimeSeparatorChange = useCallback(
    (dateTimeSeparator: string) => handlePatch({ dateTimeSeparator }),
    [handlePatch],
  );

  const handleShowDateChange = useCallback((showDate: boolean) => handlePatch({ showDate }), [handlePatch]);
  const handleShowTimeChange = useCallback((showTime: boolean) => handlePatch({ showTime }), [handlePatch]);

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, element.config.fontWeight),
    [element.config.fontWeight],
  );

  return (
    <div className="flex flex-col gap-4">
      <Field label="Source">
        <SelectField
          onChange={handleSourceChange}
          options={starMapSourceOptions(starMapElements)}
          value={element.config.starMapSourceElementId ?? starMapElements[0]?.id ?? NO_STAR_MAP_VALUE}
        />
      </Field>

      <Field label="Date format">
        <SelectField
          onChange={handleFormatChange}
          options={DATE_FORMATS.map((format) => ({
            value: format,
            label: formatStarMapDateTime(dateSource.date, format, dateSource.time, {
              dateTimeSeparator: element.config.dateTimeSeparator,
              showDate: element.config.showDate,
              showTime: element.config.showTime,
            }),
          }))}
          value={element.config.format}
        />
      </Field>

      <Field label="Display">
        <div className="flex gap-5">
          <StarMapBoolCheckbox
            checked={element.config.showDate !== false}
            label="Date"
            onCheckedChange={handleShowDateChange}
          />
          <StarMapBoolCheckbox
            checked={element.config.showTime !== false}
            label="Time"
            onCheckedChange={handleShowTimeChange}
          />
        </div>
      </Field>

      <Field label="Date and time separator">
        <SelectField
          disabled={element.config.showTime === false}
          onChange={handleDateTimeSeparatorChange}
          options={[...DATE_TIME_SEPARATOR_OPTIONS]}
          value={element.config.dateTimeSeparator ?? "space"}
        />
      </Field>

      <TextTypographyFields
        onBlur={handleBlur}
        onPatch={handlePatch}
        resolveRenderWeight={resolveRenderWeight}
        values={singleTypographyValues(element.config)}
      />
    </div>
  );
};
