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

export const StarMapFields = ({ element, onConfigChange }: StarMapFieldsProps) => {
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
        <ShadcnInput onChange={handleDateChange} type="date" value={c.date} />
      </Field>

      <Field label={t("timeField")}>
        <ShadcnInput onChange={handleTimeChange} step="1" type="time" value={c.time.slice(0, 8)} />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("latField")}>
          <ShadcnInput onChange={handleLatChange} step="0.0001" type="number" value={c.lat} />
        </Field>
        <Field label={t("lonField")}>
          <ShadcnInput onChange={handleLonChange} step="0.0001" type="number" value={c.lon} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("langField")}>
          <SelectField
            onChange={handleLangChange}
            options={[
              { value: "en", label: t("langEnglish") },
              { value: "ru", label: t("langRussian") },
            ]}
            value={c.lang}
          />
        </Field>
        <Field label={t("timezoneField")}>
          <ShadcnInput onChange={handleTimezoneChange} type="number" value={c.timezone} />
        </Field>
      </div>

      <Field label={t("shape")}>
        <SelectField
          onChange={handleShapeChange}
          options={[
            { value: "circle", label: t("circle") },
            { value: "rect", label: t("rect") },
          ]}
          value={c.shape}
        />
      </Field>

      <Field label={t("starBackground")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleBackgroundColorChange} value={c.backgroundColor} />
      </Field>

      <Field label={t("starColor")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleStarColorChange} value={c.starColor} />
      </Field>

      <Field label={t("mapThemeGridStroke")}>
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleGridStrokeChange}
          value={c.mapTheme.layers.grid?.stroke ?? c.starColor}
        />
      </Field>

      <Field label={t("mapThemeStarNameSize")}>
        <CmBackedPosterPxInput
          onKeyDown={handleStarNameSizeKeyDown}
          onPxChange={handleStarNameSizePxChange}
          px={c.mapTheme.layers["star-names"]?.fontSize ?? 11}
          pxRounding="font"
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox checked={c.showStars} label={t("showStars")} onCheckedChange={handleShowStarsChange} />
        <StarMapBoolCheckbox
          checked={c.showStarNames}
          label={t("showStarNames")}
          onCheckedChange={handleShowStarNamesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showPlanets}
          label={t("showPlanets")}
          onCheckedChange={handleShowPlanetsChange}
        />
        <StarMapBoolCheckbox
          checked={c.showPlanetNames}
          label={t("showPlanetNames")}
          onCheckedChange={handleShowPlanetNamesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showMilkyWay}
          label={t("showMilkyWay")}
          onCheckedChange={handleShowMilkyWayChange}
        />
        <StarMapBoolCheckbox checked={c.showGrid} label={t("showGrid")} onCheckedChange={handleShowGridChange} />
        <StarMapBoolCheckbox
          checked={c.showConstellationLines}
          label={t("showConstellationLines")}
          onCheckedChange={handleShowConstellationLinesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showConstellationNames}
          label={t("showConstellationNames")}
          onCheckedChange={handleShowConstellationNamesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showConstellationBoundaries}
          label={t("showConstellationBoundaries")}
          onCheckedChange={handleShowConstellationBoundariesChange}
        />
        <StarMapBoolCheckbox checked={c.showDSOs} label={t("showDSOs")} onCheckedChange={handleShowDSOsChange} />
        <StarMapBoolCheckbox
          checked={c.showDSONames}
          label={t("showDSONames")}
          onCheckedChange={handleShowDSONamesChange}
        />
        <StarMapBoolCheckbox
          checked={c.showEquatorialLine}
          label={t("showEquatorialLine")}
          onCheckedChange={handleShowEquatorialLineChange}
        />
      </div>
    </div>
  );
};
