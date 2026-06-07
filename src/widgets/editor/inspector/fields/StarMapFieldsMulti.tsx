import { useCallback } from "react";

import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import { ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";
import { pickUniform } from "../utils/pick-uniform";

import type { StarMapConfig, StarMapElement } from "@/entities/project";

type StarMapFieldsMultiProps = {
  elements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const StarMapFieldsMulti = ({ elements, onConfigChange }: StarMapFieldsMultiProps) => {
  const { t } = useLocale();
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
  const langU = pickUniform(configs, (c) => c.lang);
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

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lat: Number(event.target.value) }),
    [patchAll],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lon: Number(event.target.value) }),
    [patchAll],
  );

  const handleLangChange = useCallback((value: string) => patchAll({ lang: value }), [patchAll]);

  const handleTimezoneChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ timezone: Number(event.target.value) }),
    [patchAll],
  );

  const handleShapeChange = useCallback(
    (value: string) =>
      patchAll({
        shape: value as StarMapConfig["shape"],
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
      <Field label={t("dateField")}>
        <ShadcnInput
          onChange={handleDateChange}
          placeholder={dateU === null ? t("inspectorMixedValues") : undefined}
          type="date"
          value={dateU ?? ""}
        />
      </Field>

      <Field label={t("timeField")}>
        <ShadcnInput
          onChange={handleTimeChange}
          placeholder={timeU === null ? t("inspectorMixedValues") : undefined}
          step="1"
          type="time"
          value={timeU ?? ""}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("latField")}>
          <ShadcnInput
            onChange={handleLatChange}
            placeholder={latU === null ? t("inspectorMixedValues") : undefined}
            step="0.0001"
            type="number"
            value={latU ?? ""}
          />
        </Field>
        <Field label={t("lonField")}>
          <ShadcnInput
            onChange={handleLonChange}
            placeholder={lonU === null ? t("inspectorMixedValues") : undefined}
            step="0.0001"
            type="number"
            value={lonU ?? ""}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("langField")}>
          <SelectFieldMixed
            mixedLabel={t("inspectorMixedValues")}
            onChange={handleLangChange}
            options={[
              { value: "en", label: t("langEnglish") },
              { value: "ru", label: t("langRussian") },
            ]}
            value={langU}
          />
        </Field>
        <Field label={t("timezoneField")}>
          <ShadcnInput
            onChange={handleTimezoneChange}
            placeholder={tzU === null ? t("inspectorMixedValues") : undefined}
            type="number"
            value={tzU ?? ""}
          />
        </Field>
      </div>

      <Field label={t("shape")}>
        <SelectFieldMixed
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleShapeChange}
          options={[
            { value: "circle", label: t("circle") },
            { value: "rect", label: t("rect") },
          ]}
          value={shapeU}
        />
      </Field>

      <Field label={t("starBackground")}>
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleBackgroundColorChange}
          value={backgroundColorU ?? configs[0]?.backgroundColor ?? ""}
        />
      </Field>

      <Field label={t("starColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleStarColorChange}
          value={starColorU ?? configs[0]?.starColor ?? ""}
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showStars) ?? "indeterminate"}
          label={t("showStars")}
          onCheckedChange={handleShowStarsChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showStarNames) ?? "indeterminate"}
          label={t("showStarNames")}
          onCheckedChange={handleShowStarNamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showPlanets) ?? "indeterminate"}
          label={t("showPlanets")}
          onCheckedChange={handleShowPlanetsChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showPlanetNames) ?? "indeterminate"}
          label={t("showPlanetNames")}
          onCheckedChange={handleShowPlanetNamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showMilkyWay) ?? "indeterminate"}
          label={t("showMilkyWay")}
          onCheckedChange={handleShowMilkyWayChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showGrid) ?? "indeterminate"}
          label={t("showGrid")}
          onCheckedChange={handleShowGridChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showConstellationLines) ?? "indeterminate"}
          label={t("showConstellationLines")}
          onCheckedChange={handleShowConstellationLinesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showConstellationNames) ?? "indeterminate"}
          label={t("showConstellationNames")}
          onCheckedChange={handleShowConstellationNamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showConstellationBoundaries) ?? "indeterminate"}
          label={t("showConstellationBoundaries")}
          onCheckedChange={handleShowConstellationBoundariesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showDSOs) ?? "indeterminate"}
          label={t("showDSOs")}
          onCheckedChange={handleShowDSOsChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showDSONames) ?? "indeterminate"}
          label={t("showDSONames")}
          onCheckedChange={handleShowDSONamesChange}
        />
        <StarMapBoolCheckbox
          checked={pickUniform(configs, (c) => c.showEquatorialLine) ?? "indeterminate"}
          label={t("showEquatorialLine")}
          onCheckedChange={handleShowEquatorialLineChange}
        />
      </div>
    </div>
  );
};
