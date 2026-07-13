import { type ChangeEvent, useCallback } from "react";

import {
  COORDINATE_FORMAT_OPTIONS,
  formatCoordinatesDisplayLines,
  LOCATION_DESCRIPTION_SEPARATOR_OPTIONS,
} from "@/shared/lib/format-coordinates";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { resolveCoordinatesLocationDescription, resolveCoordinatesSource } from "@/shared/lib/star-map-data-source";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Input } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";

import { NO_STAR_MAP_VALUE, starMapSourceOptions } from "./star-map-source-options";
import { singleTypographyValues, TextTypographyFields } from "./TextTypographyFields";

import type { CoordinatesElement, StarMapElement } from "@/entities/project";

type CoordinatesFieldsProps = {
  element: CoordinatesElement;
  starMapElements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

const LOCATION_SEPARATOR_LABELS = {
  newline: "New line",
  bullet: "Middle dot",
  dash: "Em dash",
  comma: "Comma",
  pipe: "Vertical bar",
} as const;

export const CoordinatesFields = ({ element, onConfigChange, starMapElements }: CoordinatesFieldsProps) => {
  const source = resolveCoordinatesSource(element, starMapElements);
  const useStarMapLocationLabel = element.config.useStarMapLocationLabel === true;
  const resolvedLocationDescription = resolveCoordinatesLocationDescription(element, starMapElements);

  const coordinateFormatOptions = COORDINATE_FORMAT_OPTIONS.map(({ value }) => {
    const lines = formatCoordinatesDisplayLines(
      source.lat,
      source.lon,
      value,
      resolvedLocationDescription,
      element.config.locationSeparator,
      element.config.showLocation,
      element.config.showCoordinates,
    );

    return {
      value,
      label: lines.join(" · "),
    };
  });

  const locationSeparatorOptions = LOCATION_DESCRIPTION_SEPARATOR_OPTIONS.map(({ value }) => ({
    value,
    label: LOCATION_SEPARATOR_LABELS[value],
  }));

  const handleBlur = useCallback(() => {
    trackUmamiEvent("coordinates_layer_edit");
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

  const handleUseStarMapLocationLabelChange = useCallback(
    (useStarMapLocationLabel: boolean) => handlePatch({ useStarMapLocationLabel }),
    [handlePatch],
  );

  const handleLocationDescriptionChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      handlePatch({ locationDescription: event.target.value.slice(0, 100) });
    },
    [handlePatch],
  );

  const handleFormatChange = useCallback((format: string) => handlePatch({ format }), [handlePatch]);

  const handleLocationSeparatorChange = useCallback(
    (locationSeparator: string) => handlePatch({ locationSeparator }),
    [handlePatch],
  );

  const handleShowCoordinatesChange = useCallback(
    (showCoordinates: boolean) => handlePatch({ showCoordinates }),
    [handlePatch],
  );

  const handleShowLocationChange = useCallback((showLocation: boolean) => handlePatch({ showLocation }), [handlePatch]);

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

      <Field label="Location description" labelEnd={<span className="text-xs text-muted-foreground">100 max</span>}>
        <div className="flex flex-col gap-2">
          <Input
            maxLength={100}
            onBlur={handleBlur}
            onChange={handleLocationDescriptionChange}
            placeholder="e.g. Moscow, Russia"
            value={element.config.locationDescription ?? ""}
          />

          <StarMapBoolCheckbox
            checked={useStarMapLocationLabel}
            label="From star map search"
            onCheckedChange={handleUseStarMapLocationLabelChange}
          />
        </div>
      </Field>

      <Field label="Display">
        <div className="flex gap-5">
          <StarMapBoolCheckbox
            checked={element.config.showLocation !== false}
            label="Location"
            onCheckedChange={handleShowLocationChange}
          />
          <StarMapBoolCheckbox
            checked={element.config.showCoordinates !== false}
            label="Coordinates"
            onCheckedChange={handleShowCoordinatesChange}
          />
        </div>
      </Field>

      <Field label="Location separator">
        <SelectField
          disabled={element.config.showCoordinates === false || element.config.showLocation === false}
          onChange={handleLocationSeparatorChange}
          options={locationSeparatorOptions}
          value={element.config.locationSeparator ?? "newline"}
        />
      </Field>

      <Field label="Coordinate format">
        <SelectField
          disabled={element.config.showCoordinates === false}
          onChange={handleFormatChange}
          options={coordinateFormatOptions}
          value={element.config.format ?? "decimal"}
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
