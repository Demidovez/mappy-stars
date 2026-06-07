import { useCallback } from "react";

import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import { ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { StarMapBoolCheckbox } from "../ui/StarMapBoolCheckbox";

import type { StarMapConfig, StarMapElement } from "@/entities/project";

type StarMapFieldsMultiProps = {
  elements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function StarMapFieldsMulti({ elements, onConfigChange }: StarMapFieldsMultiProps) {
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

  const pickStr = (read: (c: ReturnType<typeof normalizeStarMapConfig>) => string) => {
    const first = configs[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return configs.every((c) => read(c) === v0) ? v0 : null;
  };

  const pickNum = (read: (c: ReturnType<typeof normalizeStarMapConfig>) => number) => {
    const first = configs[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return configs.every((c) => read(c) === v0) ? v0 : null;
  };

  const pickBool = (read: (c: ReturnType<typeof normalizeStarMapConfig>) => boolean) => {
    const first = configs[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return configs.every((c) => read(c) === v0) ? v0 : null;
  };

  const dateU = pickStr((c) => c.date);
  const timeU = pickStr((c) => c.time.slice(0, 8));
  const latU = pickNum((c) => c.lat);
  const lonU = pickNum((c) => c.lon);
  const langU = pickStr((c) => c.lang);
  const tzU = pickNum((c) => c.timezone);
  const shapeU = pickStr((c) => c.shape);
  const backgroundColorU = pickStr((c) => c.backgroundColor);
  const starColorU = pickStr((c) => c.starColor);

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
          type="date"
          value={dateU ?? ""}
          placeholder={dateU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleDateChange}
        />
      </Field>

      <Field label={t("timeField")}>
        <ShadcnInput
          type="time"
          step="1"
          value={timeU ?? ""}
          placeholder={timeU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleTimeChange}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("latField")}>
          <ShadcnInput
            type="number"
            step="0.0001"
            value={latU ?? ""}
            placeholder={latU == null ? t("inspectorMixedValues") : undefined}
            onChange={handleLatChange}
          />
        </Field>
        <Field label={t("lonField")}>
          <ShadcnInput
            type="number"
            step="0.0001"
            value={lonU ?? ""}
            placeholder={lonU == null ? t("inspectorMixedValues") : undefined}
            onChange={handleLonChange}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("langField")}>
          <SelectFieldMixed
            value={langU}
            mixedLabel={t("inspectorMixedValues")}
            onChange={handleLangChange}
            options={[
              { value: "en", label: t("langEnglish") },
              { value: "ru", label: t("langRussian") },
            ]}
          />
        </Field>
        <Field label={t("timezoneField")}>
          <ShadcnInput
            type="number"
            value={tzU ?? ""}
            placeholder={tzU == null ? t("inspectorMixedValues") : undefined}
            onChange={handleTimezoneChange}
          />
        </Field>
      </div>

      <Field label={t("shape")}>
        <SelectFieldMixed
          value={shapeU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleShapeChange}
          options={[
            { value: "circle", label: t("circle") },
            { value: "rect", label: t("rect") },
          ]}
        />
      </Field>

      <Field label={t("starBackground")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={backgroundColorU ?? configs[0]?.backgroundColor ?? ""}
          onChange={handleBackgroundColorChange}
        />
      </Field>

      <Field label={t("starColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={starColorU ?? configs[0]?.starColor ?? ""}
          onChange={handleStarColorChange}
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox
          label={t("showStars")}
          checked={pickBool((c) => c.showStars) ?? "indeterminate"}
          onCheckedChange={handleShowStarsChange}
        />
        <StarMapBoolCheckbox
          label={t("showStarNames")}
          checked={pickBool((c) => c.showStarNames) ?? "indeterminate"}
          onCheckedChange={handleShowStarNamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showPlanets")}
          checked={pickBool((c) => c.showPlanets) ?? "indeterminate"}
          onCheckedChange={handleShowPlanetsChange}
        />
        <StarMapBoolCheckbox
          label={t("showPlanetNames")}
          checked={pickBool((c) => c.showPlanetNames) ?? "indeterminate"}
          onCheckedChange={handleShowPlanetNamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showMilkyWay")}
          checked={pickBool((c) => c.showMilkyWay) ?? "indeterminate"}
          onCheckedChange={handleShowMilkyWayChange}
        />
        <StarMapBoolCheckbox
          label={t("showGrid")}
          checked={pickBool((c) => c.showGrid) ?? "indeterminate"}
          onCheckedChange={handleShowGridChange}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationLines")}
          checked={pickBool((c) => c.showConstellationLines) ?? "indeterminate"}
          onCheckedChange={handleShowConstellationLinesChange}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationNames")}
          checked={pickBool((c) => c.showConstellationNames) ?? "indeterminate"}
          onCheckedChange={handleShowConstellationNamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationBoundaries")}
          checked={pickBool((c) => c.showConstellationBoundaries) ?? "indeterminate"}
          onCheckedChange={handleShowConstellationBoundariesChange}
        />
        <StarMapBoolCheckbox
          label={t("showDSOs")}
          checked={pickBool((c) => c.showDSOs) ?? "indeterminate"}
          onCheckedChange={handleShowDSOsChange}
        />
        <StarMapBoolCheckbox
          label={t("showDSONames")}
          checked={pickBool((c) => c.showDSONames) ?? "indeterminate"}
          onCheckedChange={handleShowDSONamesChange}
        />
        <StarMapBoolCheckbox
          label={t("showEquatorialLine")}
          checked={pickBool((c) => c.showEquatorialLine) ?? "indeterminate"}
          onCheckedChange={handleShowEquatorialLineChange}
        />
      </div>
    </div>
  );
}
