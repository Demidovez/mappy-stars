"use client";

import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Input as ShadcnInput } from "@/shared/ui/shadcn/ui/input";
import { Textarea } from "@/shared/ui/shadcn/ui/textarea";
import { Checkbox } from "@/shared/ui/shadcn/ui/checkbox";
import { Label } from "@/shared/ui/shadcn/ui/label";

import { useLocale } from "@/shared/lib/i18n";
import {
  DateElement,
  DividerElement,
  EditorElement,
  EditorProject,
  type StarMapConfig,
  StarMapElement,
  TextElement,
} from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/lib/star-map-config";

interface InspectorPanelProps {
  project: EditorProject;
  selectedElement: EditorElement | null;
  onProjectFieldChange: (
    field:
      | "name"
      | "description"
      | "posterWidth"
      | "posterHeight"
      | "backgroundColor",
    value: string | number | null,
  ) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}

export function InspectorPanel({
  project,
  selectedElement,
  onProjectFieldChange,
  onElementChange,
  onConfigChange,
}: InspectorPanelProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useLocale();
  const isDark = resolvedTheme === "dark";

  return (
    <div className={cn(
      "flex flex-col gap-4 border rounded-2xl p-4 min-h-full transition-colors",
      isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
    )}>
      <h2 className="font-semibold">{t("inspector")}</h2>

      <Field label={t("projectName")}>
        <ShadcnInput
          value={project.name}
          onChange={(event) => onProjectFieldChange("name", event.target.value)}
        />
      </Field>

      <Field label={t("projectDescription")}>
        <Textarea
          rows={3}
          value={project.description ?? ""}
          onChange={(event) =>
            onProjectFieldChange("description", event.target.value)
          }
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label={t("canvasWidth")}>
          <ShadcnInput
            type="number"
            value={project.posterWidth}
            onChange={(event) =>
              onProjectFieldChange("posterWidth", Number(event.target.value))
            }
          />
        </Field>

        <Field label={t("canvasHeight")}>
          <ShadcnInput
            type="number"
            value={project.posterHeight}
            onChange={(event) =>
              onProjectFieldChange("posterHeight", Number(event.target.value))
            }
          />
        </Field>
      </div>

      <Field label={t("backgroundColor")}>
        <ShadcnInput
          type="color"
          className="h-10 p-1"
          value={project.backgroundColor}
          onChange={(event) =>
            onProjectFieldChange("backgroundColor", event.target.value)
          }
        />
      </Field>

      <div className="h-px bg-slate-200 dark:bg-slate-800 my-2" />

      {!selectedElement ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("noSelection")}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <h3 className="font-semibold text-blue-600 dark:text-blue-400">{selectedElement.name}</h3>

          <div className="grid grid-cols-2 gap-4">
            <Field label={t("positionX")}>
              <ShadcnInput
                type="number"
                value={selectedElement.x}
                onChange={(event) =>
                  onElementChange(selectedElement.id, {
                    x: Number(event.target.value),
                  })
                }
              />
            </Field>

            <Field label={t("positionY")}>
              <ShadcnInput
                type="number"
                value={selectedElement.y}
                onChange={(event) =>
                  onElementChange(selectedElement.id, {
                    y: Number(event.target.value),
                  })
                }
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label={t("width")}>
              <ShadcnInput
                type="number"
                value={selectedElement.width}
                onChange={(event) =>
                  onElementChange(selectedElement.id, {
                    width: Number(event.target.value),
                  })
                }
              />
            </Field>

            <Field label={t("height")}>
              <ShadcnInput
                type="number"
                value={selectedElement.height}
                onChange={(event) =>
                  onElementChange(selectedElement.id, {
                    height: Number(event.target.value),
                  })
                }
              />
            </Field>
          </div>

          <Field label={t("rotation")}>
            <ShadcnInput
              type="number"
              value={selectedElement.rotation}
              onChange={(event) =>
                onElementChange(selectedElement.id, {
                  rotation: Number(event.target.value),
                })
              }
            />
          </Field>

          {selectedElement.type === "star-map" && (
            <StarMapFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          )}
          {selectedElement.type === "date" && (
            <DateFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          )}
          {selectedElement.type === "divider" && (
            <DividerFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          )}
          {selectedElement.type === "text" && (
            <TextFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          )}
        </div>
      )}
    </div>
  );
}

function StarMapBoolCheckbox({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center space-x-2">
      <Checkbox
        id={label}
        checked={checked}
        onCheckedChange={(checked) => onCheckedChange(checked === true)}
      />
      <Label
        htmlFor={label}
        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {label}
      </Label>
    </div>
  );
}

function StarMapFields({
  element,
  onConfigChange,
}: {
  element: StarMapElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const c = normalizeStarMapConfig(element.config);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput
          type="date"
          value={c.date}
          onChange={(event) =>
            onConfigChange(element.id, { date: event.target.value })
          }
        />
      </Field>

      <Field label={t("timeField")}>
        <ShadcnInput
          type="time"
          step="1"
          value={c.time.slice(0, 8)}
          onChange={(event) =>
            onConfigChange(element.id, { time: event.target.value })
          }
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("latField")}>
          <ShadcnInput
            type="number"
            step="0.0001"
            value={c.lat}
            onChange={(event) =>
              onConfigChange(element.id, { lat: Number(event.target.value) })
            }
          />
        </Field>
        <Field label={t("lonField")}>
          <ShadcnInput
            type="number"
            step="0.0001"
            value={c.lon}
            onChange={(event) =>
              onConfigChange(element.id, { lon: Number(event.target.value) })
            }
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("langField")}>
          <SelectField
            value={c.lang}
            onChange={(value) => onConfigChange(element.id, { lang: value })}
            options={[
              { value: "en", label: "English" },
              { value: "ru", label: "Русский" },
            ]}
          />
        </Field>
        <Field label={t("timezoneField")}>
          <ShadcnInput
            type="number"
            value={c.timezone}
            onChange={(event) =>
              onConfigChange(element.id, {
                timezone: Number(event.target.value),
              })
            }
          />
        </Field>
      </div>

      <Field label={t("shape")}>
        <SelectField
          value={c.shape}
          onChange={(value) =>
            onConfigChange(element.id, {
              shape: value as StarMapConfig["shape"],
            })
          }
          options={[
            { value: "circle", label: t("circle") },
            { value: "rect", label: t("rect") },
          ]}
        />
      </Field>

      <Field label={t("starBackground")}>
        <ShadcnInput
          type="color"
          className="h-10 p-1"
          value={c.backgroundColor}
          onChange={(event) =>
            onConfigChange(element.id, { backgroundColor: event.target.value })
          }
        />
      </Field>

      <Field label={t("starColor")}>
        <ShadcnInput
          type="color"
          className="h-10 p-1"
          value={c.starColor}
          onChange={(event) =>
            onConfigChange(element.id, { starColor: event.target.value })
          }
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox
          label={t("showStars")}
          checked={c.showStars}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showStars: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showStarNames")}
          checked={c.showStarNames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showStarNames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showPlanets")}
          checked={c.showPlanets}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showPlanets: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showPlanetNames")}
          checked={c.showPlanetNames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showPlanetNames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showMilkyWay")}
          checked={c.showMilkyWay}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showMilkyWay: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showGrid")}
          checked={c.showGrid}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showGrid: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showConstellationLines")}
          checked={c.showConstellationLines}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showConstellationLines: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showConstellationNames")}
          checked={c.showConstellationNames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showConstellationNames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showConstellationBoundaries")}
          checked={c.showConstellationBoundaries}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showConstellationBoundaries: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showDSOs")}
          checked={c.showDSOs}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showDSOs: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showDSONames")}
          checked={c.showDSONames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showDSONames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showEquatorialLine")}
          checked={c.showEquatorialLine}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showEquatorialLine: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showGalacticPlane")}
          checked={c.showGalacticPlane}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showGalacticPlane: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showEclipticLine")}
          checked={c.showEclipticLine}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showEclipticLine: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showSupergalacticPlane")}
          checked={c.showSupergalacticPlane}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showSupergalacticPlane: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("useSpectralColors")}
          checked={c.useSpectralColors}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { useSpectralColors: next })
          }
        />
      </div>
    </div>
  );
}

function DateFields({
  element,
  onConfigChange,
}: {
  element: DateElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput
          type="date"
          value={element.config.date}
          onChange={(event) =>
            onConfigChange(element.id, { date: event.target.value })
          }
        />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectField
          value={element.config.format}
          onChange={(value) => onConfigChange(element.id, { format: value })}
          options={[
            { value: "long", label: "Long" },
            { value: "short", label: "Short" },
            { value: "numeric", label: "Numeric" },
          ]}
        />
      </Field>

      <Field label={t("textColor")}>
        <ShadcnInput
          type="color"
          className="h-10 p-1"
          value={element.config.color}
          onChange={(event) =>
            onConfigChange(element.id, { color: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={element.config.fontFamily}
          onChange={(event) =>
            onConfigChange(element.id, { fontFamily: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontSize")}>
        <ShadcnInput
          type="number"
          value={element.config.fontSize}
          onChange={(event) =>
            onConfigChange(element.id, { fontSize: Number(event.target.value) })
          }
        />
      </Field>

      <Field label={t("fontWeight")}>
        <ShadcnInput
          type="number"
          value={element.config.fontWeight}
          onChange={(event) =>
            onConfigChange(element.id, {
              fontWeight: Number(event.target.value),
            })
          }
        />
      </Field>
    </div>
  );
}

function DividerFields({
  element,
  onConfigChange,
}: {
  element: DividerElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("textColor")}>
        <ShadcnInput
          type="color"
          className="h-10 p-1"
          value={element.config.color}
          onChange={(event) =>
            onConfigChange(element.id, { color: event.target.value })
          }
        />
      </Field>

      <Field label={t("thickness")}>
        <ShadcnInput
          type="number"
          value={element.config.thickness}
          onChange={(event) =>
            onConfigChange(element.id, {
              thickness: Number(event.target.value),
            })
          }
        />
      </Field>
    </div>
  );
}

function TextFields({
  element,
  onConfigChange,
}: {
  element: TextElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("textField")}>
        <Textarea
          rows={4}
          value={element.config.text}
          onChange={(event) =>
            onConfigChange(element.id, { text: event.target.value })
          }
        />
      </Field>

      <Field label={t("textColor")}>
        <ShadcnInput
          type="color"
          className="h-10 p-1"
          value={element.config.color}
          onChange={(event) =>
            onConfigChange(element.id, { color: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={element.config.fontFamily}
          onChange={(event) =>
            onConfigChange(element.id, { fontFamily: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontSize")}>
        <ShadcnInput
          type="number"
          value={element.config.fontSize}
          onChange={(event) =>
            onConfigChange(element.id, { fontSize: Number(event.target.value) })
          }
        />
      </Field>

      <Field label={t("align")}>
        <SelectField
          value={element.config.align}
          onChange={(value) => onConfigChange(element.id, { align: value })}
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-slate-500 dark:text-slate-400">
        {label}
      </Label>
      {children}
    </div>
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:focus-visible:ring-slate-300"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
