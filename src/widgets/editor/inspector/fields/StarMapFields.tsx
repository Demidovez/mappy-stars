import { useCallback } from "react";

import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";

import type { StarMapConfig, StarMapElement } from "@/entities/project";

type StarMapFieldsProps = {
  element: StarMapElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function StarMapFields({ element, onConfigChange }: StarMapFieldsProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const c = normalizeStarMapConfig(element.config);

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { date: event.target.value }),
    [onConfigChange, element.id],
  );

  const handleTimeChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { time: event.target.value }),
    [onConfigChange, element.id],
  );

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { lat: Number(event.target.value) }),
    [onConfigChange, element.id],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { lon: Number(event.target.value) }),
    [onConfigChange, element.id],
  );

  const handleLangChange = useCallback(
    (value: string) => onConfigChange(element.id, { lang: value }),
    [onConfigChange, element.id],
  );

  const handleTimezoneChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) =>
      onConfigChange(element.id, {
        timezone: Number(event.target.value),
      }),
    [onConfigChange, element.id],
  );

  const handleShapeChange = useCallback(
    (value: string) =>
      onConfigChange(element.id, {
        shape: value as StarMapConfig["shape"],
      }),
    [onConfigChange, element.id],
  );

  const handleBackgroundColorChange = useCallback(
    (next: string) => {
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
    (next: boolean) => onConfigChange(element.id, { showStars: next }),
    [onConfigChange, element.id],
  );

  const handleShowStarNamesChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showStarNames: next }),
    [onConfigChange, element.id],
  );

  const handleShowPlanetsChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showPlanets: next }),
    [onConfigChange, element.id],
  );

  const handleShowPlanetNamesChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showPlanetNames: next }),
    [onConfigChange, element.id],
  );

  const handleShowMilkyWayChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showMilkyWay: next }),
    [onConfigChange, element.id],
  );

  const handleShowGridChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showGrid: next }),
    [onConfigChange, element.id],
  );

  const handleShowConstellationLinesChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showConstellationLines: next }),
    [onConfigChange, element.id],
  );

  const handleShowConstellationNamesChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showConstellationNames: next }),
    [onConfigChange, element.id],
  );

  const handleShowConstellationBoundariesChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showConstellationBoundaries: next }),
    [onConfigChange, element.id],
  );

  const handleShowDSOsChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showDSOs: next }),
    [onConfigChange, element.id],
  );

  const handleShowDSONamesChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showDSONames: next }),
    [onConfigChange, element.id],
  );

  const handleShowEquatorialLineChange = useCallback(
    (next: boolean) => onConfigChange(element.id, { showEquatorialLine: next }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput type="date" value={c.date} onChange={handleDateChange} />
      </Field>

      <Field label={t("timeField")}>
        <ShadcnInput type="time" step="1" value={c.time.slice(0, 8)} onChange={handleTimeChange} />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("latField")}>
          <ShadcnInput type="number" step="0.0001" value={c.lat} onChange={handleLatChange} />
        </Field>
        <Field label={t("lonField")}>
          <ShadcnInput type="number" step="0.0001" value={c.lon} onChange={handleLonChange} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("langField")}>
          <SelectField
            value={c.lang}
            onChange={handleLangChange}
            options={[
              { value: "en", label: t("langEnglish") },
              { value: "ru", label: t("langRussian") },
            ]}
          />
        </Field>
        <Field label={t("timezoneField")}>
          <ShadcnInput type="number" value={c.timezone} onChange={handleTimezoneChange} />
        </Field>
      </div>

      <Field label={t("shape")}>
        <SelectField
          value={c.shape}
          onChange={handleShapeChange}
          options={[
            { value: "circle", label: t("circle") },
            { value: "rect", label: t("rect") },
          ]}
        />
      </Field>

      <Field label={t("starBackground")}>
        <ColorInput {...colorPickerSessionProps} value={c.backgroundColor} onChange={handleBackgroundColorChange} />
      </Field>

      <Field label={t("starColor")}>
        <ColorInput {...colorPickerSessionProps} value={c.starColor} onChange={handleStarColorChange} />
      </Field>

      <Field label={t("mapThemeGridStroke")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={c.mapTheme.layers.grid?.stroke ?? c.starColor}
          onChange={handleGridStrokeChange}
        />
      </Field>

      <Field label={t("mapThemeStarNameSize")}>
        <CmBackedPosterPxInput
          px={c.mapTheme.layers["star-names"]?.fontSize ?? 11}
          pxRounding="font"
          onPxChange={handleStarNameSizePxChange}
          onKeyDown={handleStarNameSizeKeyDown}
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox label={t("showStars")} checked={c.showStars} onCheckedChange={handleShowStarsChange} />
        <StarMapBoolCheckbox
          label={t("showStarNames")}
          checked={c.showStarNames}
          onCheckedChange={handleShowStarNamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showPlanets")}
          checked={c.showPlanets}
          onCheckedChange={handleShowPlanetsChange}
        />
        <StarMapBoolCheckbox
          label={t("showPlanetNames")}
          checked={c.showPlanetNames}
          onCheckedChange={handleShowPlanetNamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showMilkyWay")}
          checked={c.showMilkyWay}
          onCheckedChange={handleShowMilkyWayChange}
        />
        <StarMapBoolCheckbox label={t("showGrid")} checked={c.showGrid} onCheckedChange={handleShowGridChange} />
        <StarMapBoolCheckbox
          label={t("showConstellationLines")}
          checked={c.showConstellationLines}
          onCheckedChange={handleShowConstellationLinesChange}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationNames")}
          checked={c.showConstellationNames}
          onCheckedChange={handleShowConstellationNamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationBoundaries")}
          checked={c.showConstellationBoundaries}
          onCheckedChange={handleShowConstellationBoundariesChange}
        />
        <StarMapBoolCheckbox label={t("showDSOs")} checked={c.showDSOs} onCheckedChange={handleShowDSOsChange} />
        <StarMapBoolCheckbox
          label={t("showDSONames")}
          checked={c.showDSONames}
          onCheckedChange={handleShowDSONamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showEquatorialLine")}
          checked={c.showEquatorialLine}
          onCheckedChange={handleShowEquatorialLineChange}
        />
      </div>
    </div>
  );
}
