import { ChevronDownIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";

import {
  type CanvasFrameElement,
  type CoordinatesElement,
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
  patchStarMapDimensionsForResize,
  type ApiUser,
} from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import {
  cmInputNumberFromPx,
  elementCenterOffsetXFromPoster,
  elementCenterOffsetYFromPoster,
  elementLeftFromCenterOffsetX,
  elementTopFromCenterOffsetY,
  fontSizePxFromCm,
  handlePosterRoundedPxArrowKey,
  layoutPxFromCm,
  parseCmNumberInput,
} from "@/shared/lib/poster-dimension-cm";
import {
  POSTER_PX_PER_CM,
  POSTER_PRESETS,
  POSTER_PRESET_CUSTOM_ID,
  cmToPosterPxPair,
  findMatchingPresetId,
  mmToPosterPxPair,
} from "@/shared/lib/poster-print";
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

import {
  StarMapRingDetailPanel,
  StarMapRingsListSection,
} from "./star-map-rings-inspector";
import { UserAccountMenu } from "./user-account-menu";

import type { Locale } from "@/shared/lib/i18n";

interface InspectorPanelProps {
  project: EditorProject;
  selectedElements: EditorElement[];
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
  user: ApiUser | null;
  onLogout: () => void;
  /** True while post-quiet persist countdown, or save request in flight */
  saveFooterPending: boolean;
  onExportPng: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
  onProjectFieldChange: (
    field: "posterWidth" | "posterHeight" | "backgroundColor",
    value: string | number | null,
  ) => void;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  mapRingFrameEditor: { elementId: string; frameId: string } | null;
  onMapRingFrameEditorChange: (
    next: { elementId: string; frameId: string } | null,
  ) => void;
}

export function InspectorPanel({
  project,
  selectedElements,
  currentLocale,
  onLocaleChange,
  user,
  onLogout,
  saveFooterPending,
  onExportPng,
  onExportPdf,
  isExporting,
  onProjectFieldChange,
  onPosterCanvasSizeChange,
  onElementChange,
  onConfigChange,
  mapRingFrameEditor,
  onMapRingFrameEditorChange,
}: InspectorPanelProps) {
  const { t } = useLocale();
  const derivedPresetId = useMemo(
    () => findMatchingPresetId(project.posterWidth, project.posterHeight),
    [project.posterWidth, project.posterHeight],
  );
  /** True while user chose "Custom" from the list but poster may still match a named preset. */
  const [customEditorOpen, setCustomEditorOpen] = useState(false);
  const [customWidthCm, setCustomWidthCm] = useState("");
  const [customHeightCm, setCustomHeightCm] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const selectValue =
    customEditorOpen && derivedPresetId !== POSTER_PRESET_CUSTOM_ID
      ? POSTER_PRESET_CUSTOM_ID
      : derivedPresetId;

  const showCustomFields =
    customEditorOpen || derivedPresetId === POSTER_PRESET_CUSTOM_ID;

  const posterWidthCmStr = useMemo(
    () =>
      String(Math.round((project.posterWidth / POSTER_PX_PER_CM) * 100) / 100),
    [project.posterWidth],
  );

  const posterHeightCmStr = useMemo(
    () =>
      String(Math.round((project.posterHeight / POSTER_PX_PER_CM) * 100) / 100),
    [project.posterHeight],
  );

  const customWidthFieldValue = customEditorOpen
    ? customWidthCm
    : derivedPresetId === POSTER_PRESET_CUSTOM_ID
      ? posterWidthCmStr
      : customWidthCm;

  const customHeightFieldValue = customEditorOpen
    ? customHeightCm
    : derivedPresetId === POSTER_PRESET_CUSTOM_ID
      ? posterHeightCmStr
      : customHeightCm;

  const primaryElement = selectedElements[0] ?? null;
  const multiCount = selectedElements.length;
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
        <div className="flex min-h-0 flex-1 flex-col gap-4 py-4">
          {multiCount === 0 ? (
            <div className="flex flex-col gap-4 px-4">
              <h3 className="font-semibold text-foreground">
                {t("inspectorCanvasSection")}
              </h3>

              <Field label={t("posterSizePresetLabel")}>
                <Select
                  value={selectValue}
                  onValueChange={(id) => {
                    setCustomError(null);

                    if (id === POSTER_PRESET_CUSTOM_ID) {
                      setCustomEditorOpen(true);
                      setCustomWidthCm(posterWidthCmStr);
                      setCustomHeightCm(posterHeightCmStr);

                      return;
                    }

                    setCustomEditorOpen(false);
                    const preset = POSTER_PRESETS.find((p) => p.id === id);
                    if (!preset) {
                      return;
                    }

                    const { posterWidth, posterHeight } = mmToPosterPxPair(
                      preset.widthMm,
                      preset.heightMm,
                    );
                    onPosterCanvasSizeChange(posterWidth, posterHeight);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t("posterSizePresetLabel")} />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    sideOffset={4}
                    align="start"
                    avoidCollisions={false}
                  >
                    {POSTER_PRESETS.map((preset) => (
                      <SelectItem key={preset.id} value={preset.id}>
                        {t(preset.i18nKey)}
                      </SelectItem>
                    ))}
                    <SelectItem value={POSTER_PRESET_CUSTOM_ID}>
                      {t("posterPresetCustom")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <p className="text-xs text-muted-foreground">
                {project.posterWidth} × {project.posterHeight}{" "}
                {t("posterSizePixelSuffix")}
              </p>

              {showCustomFields ? (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-4">
                    <Field label={t("posterCustomWidthCm")}>
                      <ShadcnInput
                        type="text"
                        inputMode="decimal"
                        value={customWidthFieldValue}
                        onChange={(e) => {
                          setCustomEditorOpen(true);
                          setCustomWidthCm(e.target.value);
                          setCustomError(null);
                        }}
                      />
                    </Field>
                    <Field label={t("posterCustomHeightCm")}>
                      <ShadcnInput
                        type="text"
                        inputMode="decimal"
                        value={customHeightFieldValue}
                        onChange={(e) => {
                          setCustomEditorOpen(true);
                          setCustomHeightCm(e.target.value);
                          setCustomError(null);
                        }}
                      />
                    </Field>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="self-start"
                    onClick={() => {
                      const wSrc = customEditorOpen
                        ? customWidthCm
                        : posterWidthCmStr;
                      const hSrc = customEditorOpen
                        ? customHeightCm
                        : posterHeightCmStr;
                      const w = Number.parseFloat(wSrc.replace(",", "."));
                      const h = Number.parseFloat(hSrc.replace(",", "."));

                      if (
                        !Number.isFinite(w) ||
                        !Number.isFinite(h) ||
                        w <= 0 ||
                        h <= 0
                      ) {
                        setCustomError(t("posterCustomCmInvalid"));

                        return;
                      }

                      setCustomError(null);
                      setCustomEditorOpen(false);
                      const { posterWidth, posterHeight } = cmToPosterPxPair(
                        w,
                        h,
                      );
                      onPosterCanvasSizeChange(posterWidth, posterHeight);
                    }}
                  >
                    {t("posterCustomApply")}
                  </Button>
                  {customError ? (
                    <p className="text-xs text-destructive">{customError}</p>
                  ) : null}
                </div>
              ) : null}

              <Field label={t("backgroundColor")}>
                <ColorInput
                  value={project.backgroundColor}
                  onChange={(next) =>
                    onProjectFieldChange("backgroundColor", next)
                  }
                />
              </Field>
            </div>
          ) : multiCount === 1 && primaryElement != null ? (
            (() => {
              const ringDetailFrame =
                primaryElement.type === "star-map" &&
                mapRingFrameEditor?.elementId === primaryElement.id
                  ? normalizeStarMapConfig(
                      primaryElement.config,
                    ).mapRingFrames.find(
                      (f) => f.id === mapRingFrameEditor.frameId,
                    )
                  : undefined;

              const primaryIsCircleStarMap =
                primaryElement.type === "star-map" &&
                normalizeStarMapConfig(primaryElement.config).shape ===
                  "circle";

              if (ringDetailFrame && primaryElement.type === "star-map") {
                return (
                  <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
                    <StarMapRingDetailPanel
                      element={primaryElement}
                      frame={ringDetailFrame}
                      onConfigChange={onConfigChange}
                      onBack={() => onMapRingFrameEditorChange(null)}
                    />
                  </div>
                );
              }

              return (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-4 px-4">
                    <h3 className="font-semibold text-foreground">
                      {primaryElement.name}
                    </h3>

                    {primaryElement.type !== "canvas-frame" ? (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <Field label={t("positionX")}>
                            <ShadcnInput
                              type="number"
                              step={0.001}
                              value={cmInputNumberFromPx(
                                elementCenterOffsetXFromPoster(
                                  primaryElement.x,
                                  primaryElement.width,
                                  project.posterWidth,
                                ),
                              )}
                              onChange={(event) => {
                                const cm = parseCmNumberInput(
                                  event.target.value,
                                );
                                if (cm == null) {
                                  return;
                                }

                                const dxPx = layoutPxFromCm(cm);
                                onElementChange(primaryElement.id, {
                                  x: elementLeftFromCenterOffsetX(
                                    dxPx,
                                    primaryElement.width,
                                    project.posterWidth,
                                  ),
                                });
                              }}
                              onKeyDown={(event) =>
                                handlePosterRoundedPxArrowKey(event, {
                                  readPx: () =>
                                    elementCenterOffsetXFromPoster(
                                      primaryElement.x,
                                      primaryElement.width,
                                      project.posterWidth,
                                    ),
                                  applyPx: (dxPx) =>
                                    onElementChange(primaryElement.id, {
                                      x: elementLeftFromCenterOffsetX(
                                        dxPx,
                                        primaryElement.width,
                                        project.posterWidth,
                                      ),
                                    }),
                                })
                              }
                            />
                          </Field>

                          <Field label={t("positionY")}>
                            <ShadcnInput
                              type="number"
                              step={0.001}
                              value={cmInputNumberFromPx(
                                elementCenterOffsetYFromPoster(
                                  primaryElement.y,
                                  primaryElement.height,
                                  project.posterHeight,
                                ),
                              )}
                              onChange={(event) => {
                                const cm = parseCmNumberInput(
                                  event.target.value,
                                );
                                if (cm == null) {
                                  return;
                                }

                                const dyPx = layoutPxFromCm(cm);
                                onElementChange(primaryElement.id, {
                                  y: elementTopFromCenterOffsetY(
                                    dyPx,
                                    primaryElement.height,
                                    project.posterHeight,
                                  ),
                                });
                              }}
                              onKeyDown={(event) =>
                                handlePosterRoundedPxArrowKey(event, {
                                  readPx: () =>
                                    elementCenterOffsetYFromPoster(
                                      primaryElement.y,
                                      primaryElement.height,
                                      project.posterHeight,
                                    ),
                                  applyPx: (dyPx) =>
                                    onElementChange(primaryElement.id, {
                                      y: elementTopFromCenterOffsetY(
                                        dyPx,
                                        primaryElement.height,
                                        project.posterHeight,
                                      ),
                                    }),
                                })
                              }
                            />
                          </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <Field label={t("width")}>
                            <ShadcnInput
                              type="number"
                              step={0.001}
                              value={cmInputNumberFromPx(primaryElement.width)}
                              onChange={(event) => {
                                const cm = parseCmNumberInput(
                                  event.target.value,
                                );
                                if (cm == null) {
                                  return;
                                }

                                const next = layoutPxFromCm(cm);
                                if (primaryElement.type === "star-map") {
                                  onElementChange(
                                    primaryElement.id,
                                    patchStarMapDimensionsForResize(
                                      primaryElement,
                                      next,
                                      primaryIsCircleStarMap
                                        ? next
                                        : primaryElement.height,
                                    ),
                                  );
                                } else {
                                  onElementChange(primaryElement.id, {
                                    width: next,
                                  });
                                }
                              }}
                              onKeyDown={(event) =>
                                handlePosterRoundedPxArrowKey(event, {
                                  readPx: () => primaryElement.width,
                                  applyPx: (next) => {
                                    if (primaryElement.type === "star-map") {
                                      onElementChange(
                                        primaryElement.id,
                                        patchStarMapDimensionsForResize(
                                          primaryElement,
                                          next,
                                          primaryIsCircleStarMap
                                            ? next
                                            : primaryElement.height,
                                        ),
                                      );
                                    } else {
                                      onElementChange(primaryElement.id, {
                                        width: next,
                                      });
                                    }
                                  },
                                })
                              }
                            />
                          </Field>

                          <Field label={t("height")}>
                            <ShadcnInput
                              type="number"
                              step={0.001}
                              value={cmInputNumberFromPx(primaryElement.height)}
                              disabled={primaryIsCircleStarMap}
                              aria-disabled={primaryIsCircleStarMap}
                              onChange={(event) => {
                                const cm = parseCmNumberInput(
                                  event.target.value,
                                );
                                if (cm == null) {
                                  return;
                                }

                                const nh = layoutPxFromCm(cm);
                                if (
                                  primaryElement.type === "star-map" &&
                                  !primaryIsCircleStarMap
                                ) {
                                  onElementChange(
                                    primaryElement.id,
                                    patchStarMapDimensionsForResize(
                                      primaryElement,
                                      primaryElement.width,
                                      nh,
                                    ),
                                  );
                                } else {
                                  onElementChange(primaryElement.id, {
                                    height: nh,
                                  });
                                }
                              }}
                              onKeyDown={(event) => {
                                if (primaryIsCircleStarMap) {
                                  return;
                                }
                                handlePosterRoundedPxArrowKey(event, {
                                  readPx: () => primaryElement.height,
                                  applyPx: (next) =>
                                    primaryElement.type === "star-map"
                                      ? onElementChange(
                                          primaryElement.id,
                                          patchStarMapDimensionsForResize(
                                            primaryElement,
                                            primaryElement.width,
                                            next,
                                          ),
                                        )
                                      : onElementChange(primaryElement.id, {
                                          height: next,
                                        }),
                                });
                              }}
                            />
                          </Field>
                        </div>

                        <Field label={t("rotation")}>
                          <ShadcnInput
                            type="number"
                            value={primaryElement.rotation}
                            onChange={(event) =>
                              onElementChange(primaryElement.id, {
                                rotation: Number(event.target.value),
                              })
                            }
                          />
                        </Field>
                      </>
                    ) : null}

                    {primaryElement.type === "star-map" && (
                      <>
                        <StarMapFields
                          element={primaryElement}
                          onConfigChange={onConfigChange}
                        />
                        <StarMapRingsListSection
                          element={primaryElement}
                          onConfigChange={onConfigChange}
                          onOpenRing={(frameId) =>
                            onMapRingFrameEditorChange({
                              elementId: primaryElement.id,
                              frameId,
                            })
                          }
                        />
                      </>
                    )}
                    {primaryElement.type === "date" && (
                      <DateFields
                        element={primaryElement}
                        onConfigChange={onConfigChange}
                      />
                    )}
                    {primaryElement.type === "divider" && (
                      <DividerFields
                        element={primaryElement}
                        onConfigChange={onConfigChange}
                      />
                    )}
                    {primaryElement.type === "text" && (
                      <TextFields
                        element={primaryElement}
                        onConfigChange={onConfigChange}
                      />
                    )}
                    {primaryElement.type === "coordinates" && (
                      <CoordinatesFields
                        element={primaryElement}
                        onConfigChange={onConfigChange}
                      />
                    )}
                    {primaryElement.type === "canvas-frame" && (
                      <CanvasFrameFields
                        element={primaryElement}
                        onConfigChange={onConfigChange}
                      />
                    )}
                  </div>

                  <Separator className="shrink-0" />

                  <p className="px-4 text-xs text-muted-foreground">
                    {t("inspectorCanvasHint")}
                  </p>
                </div>
              );
            })()
          ) : (
            <InspectorMultiSelectionBlock
              elements={selectedElements}
              posterWidth={project.posterWidth}
              posterHeight={project.posterHeight}
              t={t}
              onElementChange={onElementChange}
              onConfigChange={onConfigChange}
            />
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
  checked: boolean | "indeterminate";
  onCheckedChange: (next: boolean) => void;
}) {
  const inputId = useId();
  return (
    <div className="flex items-center space-x-2">
      <Checkbox
        id={inputId}
        checked={checked}
        onCheckedChange={(state) => {
          if (state === "indeterminate") {
            return;
          }
          onCheckedChange(state === true);
        }}
      />
      <Label
        htmlFor={inputId}
        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {label}
      </Label>
    </div>
  );
}

const INSPECTOR_SELECT_MIXED = "__inspector_select_mixed__";

function SelectFieldMixed({
  value,
  mixedLabel,
  onChange,
  options,
}: {
  value: string | null;
  mixedLabel: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  const selectValue = value === null ? INSPECTOR_SELECT_MIXED : value;
  return (
    <Select
      value={selectValue}
      onValueChange={(next) => {
        if (next === INSPECTOR_SELECT_MIXED) {
          return;
        }
        onChange(next);
      }}
    >
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {value === null ? (
          <SelectItem value={INSPECTOR_SELECT_MIXED}>{mixedLabel}</SelectItem>
        ) : null}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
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

      <Field label={t("starBackground")}>
        <ColorInput
          value={c.backgroundColor}
          onChange={(next) => {
            const merged = mergeStarMapThemeDefaults({
              ...c,
              backgroundColor: next,
            });
            onConfigChange(element.id, {
              backgroundColor: next,
              mapTheme: merged,
            });
          }}
        />
      </Field>

      <Field label={t("starColor")}>
        <ColorInput
          value={c.starColor}
          onChange={(next) => {
            const merged = mergeStarMapThemeDefaults({
              ...c,
              starColor: next,
            });
            onConfigChange(element.id, {
              starColor: next,
              mapTheme: merged,
            });
          }}
        />
      </Field>

      <Field label={t("mapThemeGridStroke")}>
        <ColorInput
          value={c.mapTheme.layers.grid?.stroke ?? c.starColor}
          onChange={(next) => {
            const merged = mergeStarMapThemeDefaults({
              ...c,
              mapTheme: {
                layers: {
                  ...c.mapTheme.layers,
                  grid: { ...c.mapTheme.layers.grid, stroke: next },
                },
              },
            });
            onConfigChange(element.id, { mapTheme: merged });
          }}
        />
      </Field>

      <Field label={t("mapThemeStarNameSize")}>
        <ShadcnInput
          type="number"
          step={0.001}
          min={Number((6 / POSTER_PX_PER_CM).toFixed(3))}
          max={Number((48 / POSTER_PX_PER_CM).toFixed(3))}
          value={cmInputNumberFromPx(
            c.mapTheme.layers["star-names"]?.fontSize ?? 11,
          )}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            const px = fontSizePxFromCm(cm);
            const v = Math.min(48, Math.max(6, px));
            const merged = mergeStarMapThemeDefaults({
              ...c,
              mapTheme: {
                layers: {
                  ...c.mapTheme.layers,
                  "star-names": {
                    ...c.mapTheme.layers["star-names"],
                    fontSize: v,
                  },
                },
              },
            });
            onConfigChange(element.id, { mapTheme: merged });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => c.mapTheme.layers["star-names"]?.fontSize ?? 11,
              applyPx: (nextPx) => {
                const v = Math.min(48, Math.max(6, nextPx));
                const merged = mergeStarMapThemeDefaults({
                  ...c,
                  mapTheme: {
                    layers: {
                      ...c.mapTheme.layers,
                      "star-names": {
                        ...c.mapTheme.layers["star-names"],
                        fontSize: v,
                      },
                    },
                  },
                });
                onConfigChange(element.id, { mapTheme: merged });
              },
              minPx: 6,
              maxPx: 48,
            })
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
      </div>
    </div>
  );
}

function StarMapFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: StarMapElement[];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const configs = elements.map((e) => normalizeStarMapConfig(e.config));

  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

  const pickStr = (
    read: (c: ReturnType<typeof normalizeStarMapConfig>) => string,
  ) => {
    const first = configs[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return configs.every((c) => read(c) === v0) ? v0 : null;
  };

  const pickNum = (
    read: (c: ReturnType<typeof normalizeStarMapConfig>) => number,
  ) => {
    const first = configs[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return configs.every((c) => read(c) === v0) ? v0 : null;
  };

  const pickBool = (
    read: (c: ReturnType<typeof normalizeStarMapConfig>) => boolean,
  ) => {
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

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput
          type="date"
          value={dateU ?? ""}
          placeholder={dateU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ date: event.target.value })}
        />
      </Field>

      <Field label={t("timeField")}>
        <ShadcnInput
          type="time"
          step="1"
          value={timeU ?? ""}
          placeholder={timeU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ time: event.target.value })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("latField")}>
          <ShadcnInput
            type="number"
            step="0.0001"
            value={latU ?? ""}
            placeholder={latU == null ? t("inspectorMixedValues") : undefined}
            onChange={(event) => patchAll({ lat: Number(event.target.value) })}
          />
        </Field>
        <Field label={t("lonField")}>
          <ShadcnInput
            type="number"
            step="0.0001"
            value={lonU ?? ""}
            placeholder={lonU == null ? t("inspectorMixedValues") : undefined}
            onChange={(event) => patchAll({ lon: Number(event.target.value) })}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label={t("langField")}>
          <SelectFieldMixed
            value={langU}
            mixedLabel={t("inspectorMixedValues")}
            onChange={(value) => patchAll({ lang: value })}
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
            onChange={(event) =>
              patchAll({ timezone: Number(event.target.value) })
            }
          />
        </Field>
      </div>

      <Field label={t("shape")}>
        <SelectFieldMixed
          value={shapeU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={(value) =>
            patchAll({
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
        <ColorInput
          value={backgroundColorU ?? configs[0]?.backgroundColor ?? ""}
          onChange={(next) => {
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
          }}
        />
      </Field>

      <Field label={t("starColor")}>
        <ColorInput
          value={starColorU ?? configs[0]?.starColor ?? ""}
          onChange={(next) => {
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
          }}
        />
      </Field>

      <div className="flex flex-col gap-2 pt-2">
        <StarMapBoolCheckbox
          label={t("showStars")}
          checked={pickBool((c) => c.showStars) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showStars: next })}
        />
        <StarMapBoolCheckbox
          label={t("showStarNames")}
          checked={pickBool((c) => c.showStarNames) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showStarNames: next })}
        />
        <StarMapBoolCheckbox
          label={t("showPlanets")}
          checked={pickBool((c) => c.showPlanets) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showPlanets: next })}
        />
        <StarMapBoolCheckbox
          label={t("showPlanetNames")}
          checked={pickBool((c) => c.showPlanetNames) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showPlanetNames: next })}
        />
        <StarMapBoolCheckbox
          label={t("showMilkyWay")}
          checked={pickBool((c) => c.showMilkyWay) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showMilkyWay: next })}
        />
        <StarMapBoolCheckbox
          label={t("showGrid")}
          checked={pickBool((c) => c.showGrid) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showGrid: next })}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationLines")}
          checked={pickBool((c) => c.showConstellationLines) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showConstellationLines: next })}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationNames")}
          checked={pickBool((c) => c.showConstellationNames) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showConstellationNames: next })}
        />
        <StarMapBoolCheckbox
          label={t("showConstellationBoundaries")}
          checked={
            pickBool((c) => c.showConstellationBoundaries) ?? "indeterminate"
          }
          onCheckedChange={(next) =>
            patchAll({ showConstellationBoundaries: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showDSOs")}
          checked={pickBool((c) => c.showDSOs) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showDSOs: next })}
        />
        <StarMapBoolCheckbox
          label={t("showDSONames")}
          checked={pickBool((c) => c.showDSONames) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showDSONames: next })}
        />
        <StarMapBoolCheckbox
          label={t("showEquatorialLine")}
          checked={pickBool((c) => c.showEquatorialLine) ?? "indeterminate"}
          onCheckedChange={(next) => patchAll({ showEquatorialLine: next })}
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
          step={0.001}
          value={cmInputNumberFromPx(element.config.fontSize)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              fontSize: fontSizePxFromCm(cm),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.fontSize,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  fontSize: Math.max(1, nextPx),
                }),
              minPx: 1,
            })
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
          step={0.001}
          value={cmInputNumberFromPx(element.config.thickness)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              thickness: Math.max(1, layoutPxFromCm(cm)),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.thickness,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  thickness: Math.max(1, nextPx),
                }),
              minPx: 1,
            })
          }
        />
      </Field>
    </div>
  );
}

function CanvasFrameFields({
  element,
  onConfigChange,
}: {
  element: CanvasFrameElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("frameColor")}>
        <ColorInput
          value={element.config.color}
          onChange={(next) => onConfigChange(element.id, { color: next })}
        />
      </Field>

      <Field label={t("frameStrokeWidth")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={cmInputNumberFromPx(element.config.strokeWidth)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              strokeWidth: Math.max(1, layoutPxFromCm(cm)),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.strokeWidth,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  strokeWidth: Math.max(1, nextPx),
                }),
              minPx: 1,
            })
          }
        />
      </Field>

      <Field label={t("frameInset")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={cmInputNumberFromPx(element.config.inset)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              inset: Math.max(0, layoutPxFromCm(cm)),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.inset,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  inset: Math.max(0, nextPx),
                }),
              minPx: 0,
            })
          }
        />
      </Field>

      <Field label={t("frameCornerRadius")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={cmInputNumberFromPx(element.config.borderRadius)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              borderRadius: Math.max(0, layoutPxFromCm(cm)),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.borderRadius,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  borderRadius: Math.max(0, nextPx),
                }),
              minPx: 0,
            })
          }
        />
      </Field>
    </div>
  );
}

function CoordinatesFields({
  element,
  onConfigChange,
}: {
  element: CoordinatesElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("latField")}>
        <ShadcnInput
          type="number"
          step="any"
          value={element.config.lat}
          onChange={(event) =>
            onConfigChange(element.id, { lat: Number(event.target.value) })
          }
        />
      </Field>

      <Field label={t("lonField")}>
        <ShadcnInput
          type="number"
          step="any"
          value={element.config.lon}
          onChange={(event) =>
            onConfigChange(element.id, { lon: Number(event.target.value) })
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
          step={0.001}
          value={cmInputNumberFromPx(element.config.fontSize)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              fontSize: fontSizePxFromCm(cm),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.fontSize,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  fontSize: Math.max(1, nextPx),
                }),
              minPx: 1,
            })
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
          step={0.001}
          value={cmInputNumberFromPx(element.config.fontSize)}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            onConfigChange(element.id, {
              fontSize: fontSizePxFromCm(cm),
            });
          }}
          onKeyDown={(event) =>
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => element.config.fontSize,
              applyPx: (nextPx) =>
                onConfigChange(element.id, {
                  fontSize: Math.max(1, nextPx),
                }),
              minPx: 1,
            })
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

function DateFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: DateElement[];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

  const pickStr = (read: (e: DateElement) => string) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: DateElement) => number) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const dateU = pickStr((e) => e.config.date);
  const formatU = pickStr((e) => e.config.format);
  const colorU = pickStr((e) => e.config.color);
  const fontU = pickStr((e) => e.config.fontFamily);
  const sizeU = pickNum((e) => e.config.fontSize);
  const weightU = pickNum((e) => e.config.fontWeight);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput
          type="date"
          value={dateU ?? ""}
          placeholder={dateU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ date: event.target.value })}
        />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectFieldMixed
          value={formatU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={(value) => patchAll({ format: value })}
          options={[
            { value: "long", label: t("dateFormatLong") },
            { value: "short", label: t("dateFormatShort") },
            { value: "numeric", label: t("dateFormatNumeric") },
          ]}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={(next) => patchAll({ color: next })}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={fontU ?? ""}
          placeholder={fontU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ fontFamily: event.target.value })}
        />
      </Field>

      <Field label={t("fontSize")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={sizeU == null ? "" : cmInputNumberFromPx(sizeU)}
          placeholder={sizeU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ fontSize: fontSizePxFromCm(cm) });
          }}
          onKeyDown={(event) => {
            if (sizeU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => sizeU,
              applyPx: (nextPx) => patchAll({ fontSize: Math.max(1, nextPx) }),
              minPx: 1,
            });
          }}
        />
      </Field>

      <Field label={t("fontWeight")}>
        <ShadcnInput
          type="number"
          value={weightU ?? ""}
          placeholder={weightU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) =>
            patchAll({ fontWeight: Number(event.target.value) })
          }
        />
      </Field>
    </div>
  );
}

function DividerFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: DividerElement[];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

  const pickStr = (read: (e: DividerElement) => string) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: DividerElement) => number) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const colorU = pickStr((e) => e.config.color);
  const thickU = pickNum((e) => e.config.thickness);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("textColor")}>
        <ColorInput
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={(next) => patchAll({ color: next })}
        />
      </Field>

      <Field label={t("thickness")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={thickU == null ? "" : cmInputNumberFromPx(thickU)}
          placeholder={thickU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ thickness: Math.max(1, layoutPxFromCm(cm)) });
          }}
          onKeyDown={(event) => {
            if (thickU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => thickU,
              applyPx: (nextPx) => patchAll({ thickness: Math.max(1, nextPx) }),
              minPx: 1,
            });
          }}
        />
      </Field>
    </div>
  );
}

function CanvasFrameFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: CanvasFrameElement[];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

  const pickStr = (read: (e: CanvasFrameElement) => string) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: CanvasFrameElement) => number) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const colorU = pickStr((e) => e.config.color);
  const strokeU = pickNum((e) => e.config.strokeWidth);
  const insetU = pickNum((e) => e.config.inset);
  const radiusU = pickNum((e) => e.config.borderRadius);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("frameColor")}>
        <ColorInput
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={(next) => patchAll({ color: next })}
        />
      </Field>

      <Field label={t("frameStrokeWidth")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={strokeU == null ? "" : cmInputNumberFromPx(strokeU)}
          placeholder={strokeU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ strokeWidth: Math.max(1, layoutPxFromCm(cm)) });
          }}
          onKeyDown={(event) => {
            if (strokeU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => strokeU,
              applyPx: (nextPx) =>
                patchAll({ strokeWidth: Math.max(1, nextPx) }),
              minPx: 1,
            });
          }}
        />
      </Field>

      <Field label={t("frameInset")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={insetU == null ? "" : cmInputNumberFromPx(insetU)}
          placeholder={insetU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ inset: Math.max(0, layoutPxFromCm(cm)) });
          }}
          onKeyDown={(event) => {
            if (insetU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => insetU,
              applyPx: (nextPx) => patchAll({ inset: Math.max(0, nextPx) }),
              minPx: 0,
            });
          }}
        />
      </Field>

      <Field label={t("frameCornerRadius")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={radiusU == null ? "" : cmInputNumberFromPx(radiusU)}
          placeholder={radiusU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ borderRadius: Math.max(0, layoutPxFromCm(cm)) });
          }}
          onKeyDown={(event) => {
            if (radiusU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => radiusU,
              applyPx: (nextPx) =>
                patchAll({ borderRadius: Math.max(0, nextPx) }),
              minPx: 0,
            });
          }}
        />
      </Field>
    </div>
  );
}

function CoordinatesFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: CoordinatesElement[];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

  const pickStr = (read: (e: CoordinatesElement) => string) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: CoordinatesElement) => number) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const latU = pickNum((e) => e.config.lat);
  const lonU = pickNum((e) => e.config.lon);
  const colorU = pickStr((e) => e.config.color);
  const fontU = pickStr((e) => e.config.fontFamily);
  const sizeU = pickNum((e) => e.config.fontSize);
  const alignU = pickStr((e) => e.config.align);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("latField")}>
        <ShadcnInput
          type="number"
          step="any"
          value={latU ?? ""}
          placeholder={latU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ lat: Number(event.target.value) })}
        />
      </Field>

      <Field label={t("lonField")}>
        <ShadcnInput
          type="number"
          step="any"
          value={lonU ?? ""}
          placeholder={lonU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ lon: Number(event.target.value) })}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={(next) => patchAll({ color: next })}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={fontU ?? ""}
          placeholder={fontU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ fontFamily: event.target.value })}
        />
      </Field>

      <Field label={t("fontSize")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={sizeU == null ? "" : cmInputNumberFromPx(sizeU)}
          placeholder={sizeU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ fontSize: fontSizePxFromCm(cm) });
          }}
          onKeyDown={(event) => {
            if (sizeU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => sizeU,
              applyPx: (nextPx) => patchAll({ fontSize: Math.max(1, nextPx) }),
              minPx: 1,
            });
          }}
        />
      </Field>

      <Field label={t("align")}>
        <SelectFieldMixed
          value={alignU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={(value) => patchAll({ align: value })}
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

function TextFieldsMulti({
  elements,
  onConfigChange,
}: {
  elements: TextElement[];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const ids = elements.map((e) => e.id);
  const patchAll = (patch: Record<string, unknown>) => {
    for (const id of ids) {
      onConfigChange(id, patch);
    }
  };

  const pickStr = (read: (e: TextElement) => string) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: TextElement) => number) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const textU = pickStr((e) => e.config.text);
  const colorU = pickStr((e) => e.config.color);
  const fontU = pickStr((e) => e.config.fontFamily);
  const sizeU = pickNum((e) => e.config.fontSize);
  const alignU = pickStr((e) => e.config.align);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("textField")}>
        <Textarea
          rows={4}
          value={textU ?? ""}
          placeholder={textU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ text: event.target.value })}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={(next) => patchAll({ color: next })}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={fontU ?? ""}
          placeholder={fontU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => patchAll({ fontFamily: event.target.value })}
        />
      </Field>

      <Field label={t("fontSize")}>
        <ShadcnInput
          type="number"
          step={0.001}
          value={sizeU == null ? "" : cmInputNumberFromPx(sizeU)}
          placeholder={sizeU == null ? t("inspectorMixedValues") : undefined}
          onChange={(event) => {
            const cm = parseCmNumberInput(event.target.value);
            if (cm == null) {
              return;
            }

            patchAll({ fontSize: fontSizePxFromCm(cm) });
          }}
          onKeyDown={(event) => {
            if (sizeU == null) {
              return;
            }
            handlePosterRoundedPxArrowKey(event, {
              readPx: () => sizeU,
              applyPx: (nextPx) => patchAll({ fontSize: Math.max(1, nextPx) }),
              minPx: 1,
            });
          }}
        />
      </Field>

      <Field label={t("align")}>
        <SelectFieldMixed
          value={alignU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={(value) => patchAll({ align: value })}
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

function InspectorMultiSelectionBlock({
  elements,
  posterWidth,
  posterHeight,
  t,
  onElementChange,
  onConfigChange,
}: {
  elements: EditorElement[];
  posterWidth: number;
  posterHeight: number;
  t: (key: string) => string;
  onElementChange: InspectorPanelProps["onElementChange"];
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const ids = elements.map((e) => e.id);
  const firstElement = elements[0];
  const sameType =
    firstElement != null && elements.every((e) => e.type === firstElement.type);
  const layerType = firstElement?.type;

  const patchAllLayout = (patch: Partial<EditorElement>) => {
    for (const id of ids) {
      onElementChange(id, patch);
    }
  };

  const uniformNumber = (read: (e: EditorElement) => number) => {
    const first = elements[0];
    if (first == null) {
      return null;
    }
    const v0 = read(first);
    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const centerXU = uniformNumber((e) =>
    elementCenterOffsetXFromPoster(e.x, e.width, posterWidth),
  );
  const centerYU = uniformNumber((e) =>
    elementCenterOffsetYFromPoster(e.y, e.height, posterHeight),
  );
  const wU = uniformNumber((e) => e.width);
  const hU = uniformNumber((e) => e.height);
  const rU = uniformNumber((e) => e.rotation);

  const allSelectedAreCircleStarMaps =
    sameType &&
    layerType === "star-map" &&
    (elements as StarMapElement[]).every(
      (e) => normalizeStarMapConfig(e.config).shape === "circle",
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 px-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h3 className="font-semibold text-foreground">
            {t("inspectorMultipleSelectionTitle")}
          </h3>
          <Badge variant="secondary" className="tabular-nums">
            {elements.length}
          </Badge>
        </div>

        {layerType !== "canvas-frame" ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t("positionX")}>
                <ShadcnInput
                  type="number"
                  step={0.001}
                  value={centerXU == null ? "" : cmInputNumberFromPx(centerXU)}
                  placeholder={
                    centerXU == null ? t("inspectorMixedValues") : undefined
                  }
                  onChange={(event) => {
                    const cm = parseCmNumberInput(event.target.value);
                    if (cm == null) {
                      return;
                    }

                    const dxPx = layoutPxFromCm(cm);
                    for (const el of elements) {
                      onElementChange(el.id, {
                        x: elementLeftFromCenterOffsetX(
                          dxPx,
                          el.width,
                          posterWidth,
                        ),
                      });
                    }
                  }}
                  onKeyDown={(event) => {
                    if (centerXU == null) {
                      return;
                    }
                    handlePosterRoundedPxArrowKey(event, {
                      readPx: () => centerXU,
                      applyPx: (dxPx) => {
                        for (const el of elements) {
                          onElementChange(el.id, {
                            x: elementLeftFromCenterOffsetX(
                              dxPx,
                              el.width,
                              posterWidth,
                            ),
                          });
                        }
                      },
                    });
                  }}
                />
              </Field>
              <Field label={t("positionY")}>
                <ShadcnInput
                  type="number"
                  step={0.001}
                  value={centerYU == null ? "" : cmInputNumberFromPx(centerYU)}
                  placeholder={
                    centerYU == null ? t("inspectorMixedValues") : undefined
                  }
                  onChange={(event) => {
                    const cm = parseCmNumberInput(event.target.value);
                    if (cm == null) {
                      return;
                    }

                    const dyPx = layoutPxFromCm(cm);
                    for (const el of elements) {
                      onElementChange(el.id, {
                        y: elementTopFromCenterOffsetY(
                          dyPx,
                          el.height,
                          posterHeight,
                        ),
                      });
                    }
                  }}
                  onKeyDown={(event) => {
                    if (centerYU == null) {
                      return;
                    }
                    handlePosterRoundedPxArrowKey(event, {
                      readPx: () => centerYU,
                      applyPx: (dyPx) => {
                        for (const el of elements) {
                          onElementChange(el.id, {
                            y: elementTopFromCenterOffsetY(
                              dyPx,
                              el.height,
                              posterHeight,
                            ),
                          });
                        }
                      },
                    });
                  }}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label={t("width")}>
                <ShadcnInput
                  type="number"
                  step={0.001}
                  value={wU == null ? "" : cmInputNumberFromPx(wU)}
                  placeholder={
                    wU == null ? t("inspectorMixedValues") : undefined
                  }
                  onChange={(event) => {
                    const cm = parseCmNumberInput(event.target.value);
                    if (cm == null) {
                      return;
                    }

                    const next = layoutPxFromCm(cm);
                    if (layerType === "star-map") {
                      for (const el of elements as StarMapElement[]) {
                        onElementChange(
                          el.id,
                          patchStarMapDimensionsForResize(
                            el,
                            next,
                            normalizeStarMapConfig(el.config).shape === "circle"
                              ? next
                              : el.height,
                          ),
                        );
                      }
                    } else {
                      patchAllLayout({ width: next });
                    }
                  }}
                  onKeyDown={(event) => {
                    if (wU == null) {
                      return;
                    }
                    handlePosterRoundedPxArrowKey(event, {
                      readPx: () => wU,
                      applyPx: (next) => {
                        if (layerType === "star-map") {
                          for (const el of elements as StarMapElement[]) {
                            onElementChange(
                              el.id,
                              patchStarMapDimensionsForResize(
                                el,
                                next,
                                normalizeStarMapConfig(el.config).shape ===
                                  "circle"
                                  ? next
                                  : el.height,
                              ),
                            );
                          }
                        } else {
                          patchAllLayout({ width: next });
                        }
                      },
                    });
                  }}
                />
              </Field>
              <Field label={t("height")}>
                <ShadcnInput
                  type="number"
                  step={0.001}
                  value={hU == null ? "" : cmInputNumberFromPx(hU)}
                  placeholder={
                    hU == null ? t("inspectorMixedValues") : undefined
                  }
                  disabled={allSelectedAreCircleStarMaps}
                  aria-disabled={allSelectedAreCircleStarMaps}
                  onChange={(event) => {
                    const cm = parseCmNumberInput(event.target.value);
                    if (cm == null) {
                      return;
                    }

                    const nh = layoutPxFromCm(cm);
                    if (
                      layerType === "star-map" &&
                      !allSelectedAreCircleStarMaps
                    ) {
                      for (const el of elements as StarMapElement[]) {
                        onElementChange(
                          el.id,
                          patchStarMapDimensionsForResize(el, el.width, nh),
                        );
                      }
                    } else {
                      patchAllLayout({ height: nh });
                    }
                  }}
                  onKeyDown={(event) => {
                    if (allSelectedAreCircleStarMaps || hU == null) {
                      return;
                    }
                    handlePosterRoundedPxArrowKey(event, {
                      readPx: () => hU,
                      applyPx: (next) => {
                        if (
                          layerType === "star-map" &&
                          !allSelectedAreCircleStarMaps
                        ) {
                          for (const el of elements as StarMapElement[]) {
                            onElementChange(
                              el.id,
                              patchStarMapDimensionsForResize(
                                el,
                                el.width,
                                next,
                              ),
                            );
                          }
                        } else {
                          patchAllLayout({ height: next });
                        }
                      },
                    });
                  }}
                />
              </Field>
            </div>

            <Field label={t("rotation")}>
              <ShadcnInput
                type="number"
                value={rU ?? ""}
                placeholder={rU == null ? t("inspectorMixedValues") : undefined}
                onChange={(event) =>
                  patchAllLayout({ rotation: Number(event.target.value) })
                }
              />
            </Field>
          </>
        ) : null}

        {sameType && layerType === "star-map" ? (
          <StarMapFieldsMulti
            elements={elements as StarMapElement[]}
            onConfigChange={onConfigChange}
          />
        ) : null}
        {sameType && layerType === "date" ? (
          <DateFieldsMulti
            elements={elements as DateElement[]}
            onConfigChange={onConfigChange}
          />
        ) : null}
        {sameType && layerType === "divider" ? (
          <DividerFieldsMulti
            elements={elements as DividerElement[]}
            onConfigChange={onConfigChange}
          />
        ) : null}
        {sameType && layerType === "text" ? (
          <TextFieldsMulti
            elements={elements as TextElement[]}
            onConfigChange={onConfigChange}
          />
        ) : null}
        {sameType && layerType === "coordinates" ? (
          <CoordinatesFieldsMulti
            elements={elements as CoordinatesElement[]}
            onConfigChange={onConfigChange}
          />
        ) : null}
        {sameType && layerType === "canvas-frame" ? (
          <CanvasFrameFieldsMulti
            elements={elements as CanvasFrameElement[]}
            onConfigChange={onConfigChange}
          />
        ) : null}

        {!sameType ? (
          <p className="text-sm text-muted-foreground">
            {t("inspectorMultiMixedTypesHint")}
          </p>
        ) : null}
      </div>

      <Separator className="shrink-0" />

      <p className="px-4 text-xs text-muted-foreground">
        {t("inspectorCanvasHint")}
      </p>
    </div>
  );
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
