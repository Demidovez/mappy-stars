import { useCallback } from "react";

import { CoordinateFields } from "@/features/coordinate-input";
import { PlaceAutocomplete, type PlaceSuggestion } from "@/features/location-search";
import { normalizeStarMapConfig } from "@/shared/api";
import { COORDINATE_INPUT_FORMAT_OPTIONS } from "@/shared/lib/coordinate-input-format";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import { ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";
import { useInspectorColorPickerSession } from "../ui/useInspectorColorPickerSession";
import { pickUniform } from "../utils/pick-uniform";

import { TimezoneOffsetInput } from "./TimezoneOffsetInput";

import type { StarMapElement } from "@/entities/project";

type StarMapFieldsMultiProps = {
  elements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

// Frame settings (see StarMapFields) are deliberately absent here: mixed shapes across the
// selection make the custom-frame availability veto and incompatibility warning ambiguous.

export const StarMapFieldsMulti = ({ elements, onConfigChange }: StarMapFieldsMultiProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const configs = elements.map((e) => normalizeStarMapConfig(e.config));

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const dateU = pickUniform(configs, (c) => c.date);
  const timeU = pickUniform(configs, (c) => c.time.slice(0, 8));
  const latU = pickUniform(configs, (c) => c.lat);
  const lonU = pickUniform(configs, (c) => c.lon);
  const locationLabelU = pickUniform(configs, (c) => c.locationLabel);
  const coordinateInputFormatU = pickUniform(configs, (c) => c.coordinateInputFormat);
  const tzU = pickUniform(configs, (c) => c.timezone);
  const shapeU = pickUniform(configs, (c) => c.shape);
  const backgroundColorU = pickUniform(configs, (c) => c.backgroundColor);
  const starColorU = pickUniform(configs, (c) => c.starColor);

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ date: event.target.value }),
    [patchAll],
  );

  const handleTimeChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ time: event.target.value }),
    [patchAll],
  );

  const handleLatChange = useCallback((lat: number) => patchAll({ lat }), [patchAll]);
  const handleLonChange = useCallback((lon: number) => patchAll({ lon }), [patchAll]);

  const handleCoordinateInputFormatChange = useCallback(
    (value: string) => patchAll({ coordinateInputFormat: value }),
    [patchAll],
  );

  const handleLocationLabelChange = useCallback((locationLabel: string) => patchAll({ locationLabel }), [patchAll]);

  const handlePlaceSelect = useCallback(
    (place: PlaceSuggestion) => {
      const patch: Record<string, unknown> = {
        lat: place.lat,
        locationLabel: place.label.slice(0, 100),
        lon: place.lon,
      };

      if (place.timezone !== undefined) {
        patch.timezone = place.timezone;
      }

      patchAll(patch);
    },
    [patchAll],
  );

  const handleTimezoneChange = useCallback((timezone: number) => patchAll({ timezone }), [patchAll]);

  const handleShapeChange = useCallback(
    (value: string) =>
      patchAll({
        shape: value,
      }),
    [patchAll],
  );

  const handleBackgroundColorChange = useCallback(
    (next: string) => {
      for (const el of elements) {
        const cfg = normalizeStarMapConfig(el.config);

        const merged = mergeStarMapThemeDefaults({
          ...cfg,
          backgroundColor: next,
        });

        onConfigChange(el.id, {
          backgroundColor: next,
          mapTheme: merged,
        });
      }
    },
    [onConfigChange, elements],
  );

  const handleStarColorChange = useCallback(
    (next: string) => {
      for (const el of elements) {
        const cfg = normalizeStarMapConfig(el.config);

        const merged = mergeStarMapThemeDefaults({
          ...cfg,
          starColor: next,
        });

        onConfigChange(el.id, {
          starColor: next,
          mapTheme: merged,
        });
      }
    },
    [onConfigChange, elements],
  );

  const handleShowStarsChange = useCallback((next: boolean) => patchAll({ showStars: next }), [patchAll]);
  const handleShowStarNamesChange = useCallback((next: boolean) => patchAll({ showStarNames: next }), [patchAll]);
  const handleShowPlanetsChange = useCallback((next: boolean) => patchAll({ showPlanets: next }), [patchAll]);
  const handleShowPlanetNamesChange = useCallback((next: boolean) => patchAll({ showPlanetNames: next }), [patchAll]);
  const handleShowMilkyWayChange = useCallback((next: boolean) => patchAll({ showMilkyWay: next }), [patchAll]);
  const handleShowGridChange = useCallback((next: boolean) => patchAll({ showGrid: next }), [patchAll]);

  const handleShowConstellationLinesChange = useCallback(
    (next: boolean) => patchAll({ showConstellationLines: next }),
    [patchAll],
  );

  const handleShowConstellationNamesChange = useCallback(
    (next: boolean) => patchAll({ showConstellationNames: next }),
    [patchAll],
  );

  const handleShowConstellationBoundariesChange = useCallback(
    (next: boolean) => patchAll({ showConstellationBoundaries: next }),
    [patchAll],
  );

  const handleShowDSOsChange = useCallback((next: boolean) => patchAll({ showDSOs: next }), [patchAll]);
  const handleShowDSONamesChange = useCallback((next: boolean) => patchAll({ showDSONames: next }), [patchAll]);

  const handleShowEquatorialLineChange = useCallback(
    (next: boolean) => patchAll({ showEquatorialLine: next }),
    [patchAll],
  );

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

      <div className="grid grid-cols-2 gap-2">
        <Field label="Time">
          <ShadcnInput
            onChange={handleTimeChange}
            placeholder={timeU === null ? "Various" : undefined}
            step="1"
            type="time"
            value={timeU ?? ""}
          />
        </Field>
        <Field label="Timezone">
          <TimezoneOffsetInput
            onChange={handleTimezoneChange}
            placeholder={tzU === null ? "Various" : undefined}
            value={tzU}
          />
        </Field>
      </div>

      <Field label="Location">
        <PlaceAutocomplete
          biasLat={latU ?? undefined}
          biasLon={lonU ?? undefined}
          onSelect={handlePlaceSelect}
          onValueChange={handleLocationLabelChange}
          placeholder={locationLabelU === null ? "Various" : undefined}
          value={locationLabelU ?? ""}
        />
      </Field>

      <Field label="Coordinate format">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleCoordinateInputFormatChange}
          options={COORDINATE_INPUT_FORMAT_OPTIONS.map(({ value, label }) => ({ value, label }))}
          value={coordinateInputFormatU}
        />
      </Field>

      <CoordinateFields
        coordinateInputFormat={coordinateInputFormatU ?? "decimal"}
        lat={latU}
        lon={lonU}
        onLatChange={handleLatChange}
        onLonChange={handleLonChange}
      />

      <Field label="Shape">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleShapeChange}
          options={[
            { value: "circle", label: "Circle" },
            { value: "rect", label: "Rectangle" },
          ]}
          value={shapeU}
        />
      </Field>

      <Field label="Star field background">
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleBackgroundColorChange}
          value={backgroundColorU ?? configs[0]?.backgroundColor ?? ""}
        />
      </Field>

      <Field label="Star color">
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleStarColorChange}
          value={starColorU ?? configs[0]?.starColor ?? ""}
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showStars) ?? "indeterminate"}
          label="Stars"
          onCheckedChange={handleShowStarsChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showStarNames) ?? "indeterminate"}
          label="Star names"
          onCheckedChange={handleShowStarNamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showPlanets) ?? "indeterminate"}
          label="Planets"
          onCheckedChange={handleShowPlanetsChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showPlanetNames) ?? "indeterminate"}
          label="Planet names"
          onCheckedChange={handleShowPlanetNamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showMilkyWay) ?? "indeterminate"}
          label="Milky Way"
          onCheckedChange={handleShowMilkyWayChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showGrid) ?? "indeterminate"}
          label="Grid"
          onCheckedChange={handleShowGridChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showConstellationLines) ?? "indeterminate"}
          label="Constellation lines"
          onCheckedChange={handleShowConstellationLinesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showConstellationNames) ?? "indeterminate"}
          label="Constellation names"
          onCheckedChange={handleShowConstellationNamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showConstellationBoundaries) ?? "indeterminate"}
          label="Constellation boundaries"
          onCheckedChange={handleShowConstellationBoundariesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showDSOs) ?? "indeterminate"}
          label="Deep - sky objects"
          onCheckedChange={handleShowDSOsChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showDSONames) ?? "indeterminate"}
          label="DSO names"
          onCheckedChange={handleShowDSONamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showEquatorialLine) ?? "indeterminate"}
          label="Celestial equator"
          onCheckedChange={handleShowEquatorialLineChange}
        />
      </div>
    </div>
  );
};
