import { useCallback } from "react";

import { CoordinateFields } from "@/features/coordinate-input";
import { PlaceAutocomplete, type PlaceSuggestion } from "@/features/location-search";
import { normalizeStarMapConfig } from "@/shared/api";
import { COORDINATE_INPUT_FORMAT_OPTIONS } from "@/shared/lib/coordinate-input-format";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent, trackUmamiEventOnce } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, DatePickerField, SliderField, TimePickerField } from "@/shared/ui";

import { Field } from "../ui/Field";
import { INSPECTOR_DROPDOWN_IDS } from "../ui/InspectorDropdownSessionProvider";
import { SelectField } from "../ui/SelectField";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";
import { useInspectorColorPickerSession } from "../ui/useInspectorColorPickerSession";
import { useInspectorDropdownSession } from "../ui/useInspectorDropdownSession";

import { TimezoneOffsetInput } from "./TimezoneOffsetInput";

import type { StarMapElement } from "@/entities/project";

type StarMapFieldsProps = {
  element: StarMapElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const StarMapFields = ({ element, onConfigChange }: StarMapFieldsProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const dateDropdownSession = useInspectorDropdownSession(INSPECTOR_DROPDOWN_IDS.starMapDate);
  const timeDropdownSession = useInspectorDropdownSession(INSPECTOR_DROPDOWN_IDS.starMapTime);
  const c = normalizeStarMapConfig(element.config);
  const milkyWayOpacityPercent = Math.round((c.mapTheme.layers["milky-way"]?.fillOpacity ?? 0.65) * 100);

  const trackConfiguredMilestone = useCallback((config: ReturnType<typeof normalizeStarMapConfig>) => {
    if (config.date && Number.isFinite(config.lat) && Number.isFinite(config.lon)) {
      trackUmamiEventOnce("star_map_configured");
    }
  }, []);

  const handleDateTimeBlur = useCallback(() => {
    trackUmamiEvent("star_map_datetime_set");
    trackConfiguredMilestone(normalizeStarMapConfig(element.config));
  }, [element.config, trackConfiguredMilestone]);

  const handleLocationBlur = useCallback(() => {
    trackUmamiEvent("star_map_location_set");
    trackConfiguredMilestone(normalizeStarMapConfig(element.config));
  }, [element.config, trackConfiguredMilestone]);

  const handleDateChange = useCallback(
    (date: string) => {
      onConfigChange(element.id, { date });
      trackConfiguredMilestone(normalizeStarMapConfig({ ...element.config, date }));
    },
    [onConfigChange, element.id, element.config, trackConfiguredMilestone],
  );

  const handleTimeChange = useCallback(
    (time: string) => onConfigChange(element.id, { time }),
    [onConfigChange, element.id],
  );

  const handleLatChange = useCallback(
    (lat: number) => {
      onConfigChange(element.id, { lat });
      trackConfiguredMilestone(normalizeStarMapConfig({ ...element.config, lat }));
    },
    [onConfigChange, element.id, element.config, trackConfiguredMilestone],
  );

  const handleLonChange = useCallback(
    (lon: number) => {
      onConfigChange(element.id, { lon });
      trackConfiguredMilestone(normalizeStarMapConfig({ ...element.config, lon }));
    },
    [onConfigChange, element.id, element.config, trackConfiguredMilestone],
  );

  const handleCoordinateInputFormatChange = useCallback(
    (value: string) => onConfigChange(element.id, { coordinateInputFormat: value }),
    [onConfigChange, element.id],
  );

  const handleLocationLabelChange = useCallback(
    (locationLabel: string) => {
      onConfigChange(element.id, { locationLabel });
      trackUmamiEvent("star_map_location_set");
      trackConfiguredMilestone(normalizeStarMapConfig({ ...element.config, locationLabel }));
    },
    [onConfigChange, element.id, element.config, trackConfiguredMilestone],
  );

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

      onConfigChange(element.id, patch);
      trackUmamiEvent("star_map_location_autocomplete");
      trackUmamiEvent("star_map_location_set");
      trackConfiguredMilestone(
        normalizeStarMapConfig({
          ...element.config,
          lat: place.lat,
          locationLabel: place.label.slice(0, 100),
          lon: place.lon,
          ...(place.timezone !== undefined ? { timezone: place.timezone } : {}),
        }),
      );
    },
    [onConfigChange, element.id, element.config, trackConfiguredMilestone],
  );

  const handleTimezoneChange = useCallback(
    (timezone: number) => onConfigChange(element.id, { timezone }),
    [onConfigChange, element.id],
  );

  const handleBackgroundColorChange = useCallback(
    (next: string) => {
      trackUmamiEvent("star_map_color_change", { field: "backgroundColor" });

      const cfg = normalizeStarMapConfig(element.config);

      const merged = mergeStarMapThemeDefaults({
        ...cfg,
        backgroundColor: next,
      });

      onConfigChange(element.id, {
        backgroundColor: next,
        mapTheme: merged,
      });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleStarColorChange = useCallback(
    (next: string) => {
      trackUmamiEvent("star_map_color_change", { field: "starColor" });

      const cfg = normalizeStarMapConfig(element.config);

      const merged = mergeStarMapThemeDefaults({
        ...cfg,
        starColor: next,
      });

      onConfigChange(element.id, {
        starColor: next,
        mapTheme: merged,
      });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleGridStrokeChange = useCallback(
    (next: string) => {
      trackUmamiEvent("star_map_color_change", { field: "gridStroke" });

      const cfg = normalizeStarMapConfig(element.config);

      const merged = mergeStarMapThemeDefaults({
        ...cfg,
        mapTheme: {
          layers: {
            ...cfg.mapTheme.layers,
            grid: { ...cfg.mapTheme.layers.grid, stroke: next },
          },
        },
      });

      onConfigChange(element.id, { mapTheme: merged });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleMilkyWayColorChange = useCallback(
    (next: string) => {
      trackUmamiEvent("star_map_color_change", { field: "milkyWay" });

      const cfg = normalizeStarMapConfig(element.config);

      const merged = mergeStarMapThemeDefaults({
        ...cfg,
        mapTheme: {
          layers: {
            ...cfg.mapTheme.layers,
            "milky-way": { ...cfg.mapTheme.layers["milky-way"], fill: next },
          },
        },
      });

      onConfigChange(element.id, { mapTheme: merged });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleMilkyWayOpacityChange = useCallback(
    (values: number[]) => {
      const percent = values[0];

      if (typeof percent !== "number") {
        return;
      }

      const cfg = normalizeStarMapConfig(element.config);

      const merged = mergeStarMapThemeDefaults({
        ...cfg,
        mapTheme: {
          layers: {
            ...cfg.mapTheme.layers,
            "milky-way": { ...cfg.mapTheme.layers["milky-way"], fillOpacity: percent / 100 },
          },
        },
      });

      onConfigChange(element.id, { mapTheme: merged });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleStarNameSizePxChange = useCallback(
    (nextPx: number) => {
      const cfg = normalizeStarMapConfig(element.config);
      const v = Math.min(48, Math.max(6, nextPx));

      const merged = mergeStarMapThemeDefaults({
        ...cfg,
        mapTheme: {
          layers: {
            ...cfg.mapTheme.layers,
            "star-names": {
              ...cfg.mapTheme.layers["star-names"],
              fontSize: v,
            },
          },
        },
      });

      onConfigChange(element.id, { mapTheme: merged });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleStarNameSizeKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      const cfg = normalizeStarMapConfig(element.config);

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => cfg.mapTheme.layers["star-names"]?.fontSize ?? 11,
        applyPx: (nextPx) => {
          const v = Math.min(48, Math.max(6, nextPx));

          const merged = mergeStarMapThemeDefaults({
            ...cfg,
            mapTheme: {
              layers: {
                ...cfg.mapTheme.layers,
                "star-names": {
                  ...cfg.mapTheme.layers["star-names"],
                  fontSize: v,
                },
              },
            },
          });

          onConfigChange(element.id, { mapTheme: merged });
        },
        minPx: 6,
        maxPx: 48,
      });
    },
    [onConfigChange, element.id, element.config],
  );

  const handleShowStarsChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showStars", enabled: next });
      onConfigChange(element.id, { showStars: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowStarNamesChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showStarNames", enabled: next });
      onConfigChange(element.id, { showStarNames: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowPlanetsChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showPlanets", enabled: next });
      onConfigChange(element.id, { showPlanets: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowPlanetNamesChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showPlanetNames", enabled: next });
      onConfigChange(element.id, { showPlanetNames: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowMilkyWayChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showMilkyWay", enabled: next });
      onConfigChange(element.id, { showMilkyWay: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowGridChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showGrid", enabled: next });
      onConfigChange(element.id, { showGrid: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowConstellationLinesChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showConstellationLines", enabled: next });
      onConfigChange(element.id, { showConstellationLines: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowConstellationNamesChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showConstellationNames", enabled: next });
      onConfigChange(element.id, { showConstellationNames: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowConstellationBoundariesChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showConstellationBoundaries", enabled: next });
      onConfigChange(element.id, { showConstellationBoundaries: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowDSOsChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showDSOs", enabled: next });
      onConfigChange(element.id, { showDSOs: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowDSONamesChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showDSONames", enabled: next });
      onConfigChange(element.id, { showDSONames: next });
    },
    [onConfigChange, element.id],
  );

  const handleShowEquatorialLineChange = useCallback(
    (next: boolean) => {
      trackUmamiEvent("star_map_layer_toggle", { layer: "showEquatorialLine", enabled: next });
      onConfigChange(element.id, { showEquatorialLine: next });
    },
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Date">
        <DatePickerField
          onBlur={handleDateTimeBlur}
          onChange={handleDateChange}
          onOpenChange={dateDropdownSession.onOpenChange}
          open={dateDropdownSession.open}
          value={c.date}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Time">
          <TimePickerField
            onBlur={handleDateTimeBlur}
            onChange={handleTimeChange}
            onOpenChange={timeDropdownSession.onOpenChange}
            open={timeDropdownSession.open}
            value={c.time}
          />
        </Field>
        <Field label="Timezone">
          <TimezoneOffsetInput onChange={handleTimezoneChange} value={c.timezone} />
        </Field>
      </div>

      <Field label="Location">
        <PlaceAutocomplete
          biasLat={c.lat}
          biasLon={c.lon}
          onSelect={handlePlaceSelect}
          onValueChange={handleLocationLabelChange}
          value={c.locationLabel}
        />
      </Field>

      <Field label="Coordinate format">
        <SelectField
          onChange={handleCoordinateInputFormatChange}
          options={COORDINATE_INPUT_FORMAT_OPTIONS.map(({ value, label }) => ({ value, label }))}
          value={c.coordinateInputFormat}
        />
      </Field>

      <CoordinateFields
        coordinateInputFormat={c.coordinateInputFormat}
        lat={c.lat}
        lon={c.lon}
        onBlur={handleLocationBlur}
        onLatChange={handleLatChange}
        onLonChange={handleLonChange}
      />

      <Field label="Star field background">
        <ColorInput {...colorPickerSessionProps} onChange={handleBackgroundColorChange} value={c.backgroundColor} />
      </Field>

      <Field label="Star color">
        <ColorInput {...colorPickerSessionProps} onChange={handleStarColorChange} value={c.starColor} />
      </Field>

      <Field label="Milky Way color">
        <div className="flex flex-col gap-2">
          <ColorInput
            {...colorPickerSessionProps}
            hideOpacity
            onChange={handleMilkyWayColorChange}
            value={c.mapTheme.layers["milky-way"]?.fill ?? c.starColor}
          />
          <SliderField
            aria-label="Milky Way opacity"
            label="Opacity"
            max={100}
            min={0}
            onValueChange={handleMilkyWayOpacityChange}
            step={1}
            value={[milkyWayOpacityPercent]}
            valueLabel={`${milkyWayOpacityPercent}%`}
          />
        </div>
      </Field>

      <Field label="Grid line color">
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleGridStrokeChange}
          value={c.mapTheme.layers.grid?.stroke ?? c.starColor}
        />
      </Field>

      <Field label="Star name size (cm)">
        <CmBackedPosterPxInput
          onKeyDown={handleStarNameSizeKeyDown}
          onPxChange={handleStarNameSizePxChange}
          px={c.mapTheme.layers["star-names"]?.fontSize ?? 11}
          pxRounding="font"
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox checked={c.showStars} label="Stars" onCheckedChange={handleShowStarsChange} />
        <StarMapBoolCheckbox checked={c.showStarNames} label="Star names" onCheckedChange={handleShowStarNamesChange} />
        <StarMapBoolCheckbox checked={c.showPlanets} label="Planets" onCheckedChange={handleShowPlanetsChange} />
        <StarMapBoolCheckbox
          checked={c.showPlanetNames}
          label="Planet names"
          onCheckedChange={handleShowPlanetNamesChange}
        />
        <StarMapBoolCheckbox checked={c.showMilkyWay} label="Milky Way" onCheckedChange={handleShowMilkyWayChange} />
        <StarMapBoolCheckbox checked={c.showGrid} label="Grid" onCheckedChange={handleShowGridChange} />
        <StarMapBoolCheckbox
          checked={c.showConstellationLines}
          label="Constellation lines"
          onCheckedChange={handleShowConstellationLinesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showConstellationNames}
          label="Constellation names"
          onCheckedChange={handleShowConstellationNamesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showConstellationBoundaries}
          label="Constellation boundaries"
          onCheckedChange={handleShowConstellationBoundariesChange}
        />
        <StarMapBoolCheckbox checked={c.showDSOs} label="Deep - sky objects" onCheckedChange={handleShowDSOsChange} />
        <StarMapBoolCheckbox checked={c.showDSONames} label="DSO names" onCheckedChange={handleShowDSONamesChange} />
        <StarMapBoolCheckbox
          checked={c.showEquatorialLine}
          label="Celestial equator"
          onCheckedChange={handleShowEquatorialLineChange}
        />
      </div>
    </div>
  );
};
