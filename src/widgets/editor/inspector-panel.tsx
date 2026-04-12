import { ChevronDownIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import {
  type DateElement,
  type DividerElement,
  type EditorElement,
  type EditorProject,
  type StarMapConfig,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import {
  getAppVersion,
  normalizeStarMapConfig,
  type ApiUser,
} from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Badge,
  Button,
  ColorInput,
  Input as ShadcnInput,
  Textarea,
  Checkbox,
  Label,
  LocaleSwitcher,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  ThemeToggle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";

import { UserAccountMenu } from "./user-account-menu";

import type { Locale } from "@/shared/lib/i18n";

interface InspectorPanelProps {
  project: EditorProject;
  selectedElement: EditorElement | null;
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
  user: ApiUser | null;
  onLogout: () => void;
  /** True while autosave debounce or save request is in progress */
  saveFooterPending: boolean;
  onExportPng: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
  onProjectFieldChange: (
    field: "posterWidth" | "posterHeight" | "backgroundColor",
    value: string | number | null,
  ) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}

export function InspectorPanel({
  project,
  selectedElement,
  currentLocale,
  onLocaleChange,
  user,
  onLogout,
  saveFooterPending,
  onExportPng,
  onExportPdf,
  isExporting,
  onProjectFieldChange,
  onElementChange,
  onConfigChange,
}: InspectorPanelProps) {
  const { t } = useLocale();
  const [serverVersion, setServerVersion] = useState<string | null | undefined>(
    undefined,
  );

  useEffect(() => {
    void getAppVersion()
      .then((res) =>
        setServerVersion(
          typeof res.version === "string" && res.version.trim()
            ? res.version.trim()
            : null,
        ),
      )
      .catch(() => setServerVersion(null));
  }, []);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col border-l border-border transition-colors bg-card text-card-foreground",
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="min-w-0 shrink">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isExporting}
                className="gap-1"
                aria-label={t("export")}
              >
                <DownloadIcon
                  className="size-4 shrink-0 opacity-70"
                  aria-hidden
                />
                <span className="inline-grid min-w-0 shrink justify-items-stretch">
                  <span
                    className="invisible col-start-1 row-start-1 min-w-0 truncate"
                    aria-hidden
                  >
                    {t("export")}
                  </span>
                  {isExporting ? (
                    <span className="col-start-1 row-start-1 flex min-h-5 items-center justify-center">
                      <Loader2Icon
                        className="size-4 shrink-0 animate-spin opacity-70"
                        aria-hidden
                      />
                    </span>
                  ) : (
                    <span className="col-start-1 row-start-1 min-w-0 truncate">
                      {t("export")}
                    </span>
                  )}
                </span>
                <ChevronDownIcon className="size-4 shrink-0 opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-40">
              <DropdownMenuItem
                disabled={isExporting}
                onSelect={() => {
                  onExportPng();
                }}
              >
                {t("exportPng")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={isExporting}
                onSelect={() => {
                  onExportPdf();
                }}
              >
                {t("exportPdf")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <ThemeToggle
            switchToLightThemeLabel={t("switchToLightTheme")}
            switchToDarkThemeLabel={t("switchToDarkTheme")}
          />
          <LocaleSwitcher
            currentLocale={currentLocale}
            onLocaleChange={onLocaleChange}
            triggerAriaLabel={t("localeSwitcherAriaLabel")}
          />
          {user ? <UserAccountMenu user={user} onLogout={onLogout} /> : null}
        </div>
      </div>

      <ScrollArea className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <div className="flex flex-col gap-4 px-4 pt-4 pb-4">
          <h2 className="font-semibold">{t("inspector")}</h2>

          {!selectedElement ? (
            <div className="flex flex-col gap-4">
              <h3 className="font-semibold text-foreground">
                {t("inspectorCanvasSection")}
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <Field label={t("canvasWidth")}>
                  <ShadcnInput
                    type="number"
                    value={project.posterWidth}
                    onChange={(event) =>
                      onProjectFieldChange(
                        "posterWidth",
                        Number(event.target.value),
                      )
                    }
                  />
                </Field>

                <Field label={t("canvasHeight")}>
                  <ShadcnInput
                    type="number"
                    value={project.posterHeight}
                    onChange={(event) =>
                      onProjectFieldChange(
                        "posterHeight",
                        Number(event.target.value),
                      )
                    }
                  />
                </Field>
              </div>

              <Field label={t("backgroundColor")}>
                <ColorInput
                  value={project.backgroundColor}
                  onChange={(next) =>
                    onProjectFieldChange("backgroundColor", next)
                  }
                />
              </Field>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <h3 className="font-semibold text-foreground">
                {selectedElement.name}
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <Field label={t("positionX")}>
                  <ShadcnInput
                    type="number"
                    step={0.01}
                    value={roundPositionCoordinate(selectedElement.x)}
                    onChange={(event) =>
                      onElementChange(selectedElement.id, {
                        x: roundPositionCoordinate(Number(event.target.value)),
                      })
                    }
                  />
                </Field>

                <Field label={t("positionY")}>
                  <ShadcnInput
                    type="number"
                    step={0.01}
                    value={roundPositionCoordinate(selectedElement.y)}
                    onChange={(event) =>
                      onElementChange(selectedElement.id, {
                        y: roundPositionCoordinate(Number(event.target.value)),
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

              <Separator className="my-2" />

              <p className="text-xs text-muted-foreground">
                {t("inspectorCanvasHint")}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      <footer
        className={cn(
          "shrink-0 border-t border-border px-4 pt-2.5 pb-2 text-xs text-muted-foreground",
        )}
      >
        <div className="relative h-6 w-full">
          <span
            className={cn(
              "absolute inset-0 flex items-center gap-2 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending
                ? "opacity-100"
                : "pointer-events-none opacity-0",
            )}
          >
            <span className="min-w-0 truncate">{t("statusSaving")}</span>
            <Loader2Icon
              className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden
            />
          </span>
          <span
            className={cn(
              "absolute inset-0 flex items-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending
                ? "pointer-events-none opacity-0"
                : "opacity-100",
            )}
          >
            <span className="flex min-w-0 max-w-full items-center gap-1.5">
              {serverVersion === undefined ? (
                <span className="truncate text-muted-foreground" aria-hidden>
                  …
                </span>
              ) : (
                <>
                  {serverVersion ? (
                    <span className="min-w-0 truncate text-muted-foreground">
                      {t("appVersionPrefix")} {serverVersion}
                    </span>
                  ) : null}
                  {user ? (
                    <Badge
                      variant="outline"
                      className="h-auto max-w-full truncate border-border/60 bg-transparent px-1.5 py-1 text-[10px] font-normal leading-none text-muted-foreground"
                    >
                      {t("plan")}: {user.subscriptionTier}
                    </Badge>
                  ) : null}
                </>
              )}
            </span>
          </span>
        </div>
      </footer>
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
              { value: "en", label: t("langEnglish") },
              { value: "ru", label: t("langRussian") },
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

      <Field label={t("starColor")}>
        <ColorInput
          value={c.starColor}
          onChange={(next) => onConfigChange(element.id, { starColor: next })}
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
            { value: "long", label: t("dateFormatLong") },
            { value: "short", label: t("dateFormatShort") },
            { value: "numeric", label: t("dateFormatNumeric") },
          ]}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          value={element.config.color}
          onChange={(next) => onConfigChange(element.id, { color: next })}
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
        <ColorInput
          value={element.config.color}
          onChange={(next) => onConfigChange(element.id, { color: next })}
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
        <ColorInput
          value={element.config.color}
          onChange={(next) => onConfigChange(element.id, { color: next })}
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

function roundPositionCoordinate(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Number(value.toFixed(2));
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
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
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
