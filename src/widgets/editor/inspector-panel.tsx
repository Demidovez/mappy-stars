import {
  ArrowLeftIcon,
  ChevronDownIcon,
  Copy,
  DownloadIcon,
  EllipsisVerticalIcon,
  Eye,
  EyeOff,
  ImageIcon,
  Loader2Icon,
  PencilLine,
  Trash2,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  type CanvasFrameElement,
  type CoordinatesElement,
  type DateElement,
  type DividerElement,
  type EditorElement,
  type EditorProject,
  type ImageElement,
  type StarMapConfig,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import { UserImageGalleryDialog } from "@/features/user-image-gallery/user-image-gallery-dialog";
import {
  fetchUserImageBlob,
  listUserImages,
  normalizeStarMapConfig,
  patchStarMapDimensionsForResize,
  type ApiUser,
} from "@/shared/api";
import { formatHexColor, parseHexColor } from "@/shared/lib/color";
import { useLocale } from "@/shared/lib/i18n";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import {
  POSTER_BACKGROUND_OBJECT_FITS,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import {
  elementCenterOffsetXFromPoster,
  elementCenterOffsetYFromPoster,
  elementLeftFromCenterOffsetX,
  elementTopFromCenterOffsetY,
  handlePosterRoundedPxArrowKey,
} from "@/shared/lib/poster-dimension-cm";
import {
  POSTER_FORMAT_BASES,
  POSTER_PX_PER_CM,
  POSTER_PRESET_CUSTOM_ID,
  cmToPosterPxPair,
  findPosterFormatBaseById,
  matchPosterToFormatBase,
  mmToPosterPxPair,
  posterMmForFormatBase,
} from "@/shared/lib/poster-print";
import { cn } from "@/shared/lib/utils";
import {
  Badge,
  Button,
  CmBackedPosterPxInput,
  ColorInput,
  type ColorInputProps,
  Input as ShadcnInput,
  Textarea,
  Checkbox,
  Label,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

import { ImageFields, ImageFieldsMulti } from "./image-fields-inspector";
import { InspectorChangelogFooter } from "./inspector-changelog-footer";
import {
  StarMapRingDetailPanel,
  StarMapRingsListSection,
} from "./star-map-rings-inspector";

import type { UserImageSummary } from "@/shared/api/types";

function posterBackgroundFitTranslationKey(
  fit: PosterBackgroundObjectFit,
): string {
  if (fit === "contain") {
    return "posterBackgroundObjectFitContain";
  }

  if (fit === "fill") {
    return "posterBackgroundObjectFitFill";
  }

  return "posterBackgroundObjectFitCover";
}

function posterBackgroundPositionTranslationKey(
  position: PosterBackgroundObjectPosition,
): string {
  const keys: Record<PosterBackgroundObjectPosition, string> = {
    center: "posterBackgroundPositionCenter",
    top: "posterBackgroundPositionTop",
    bottom: "posterBackgroundPositionBottom",
    left: "posterBackgroundPositionLeft",
    right: "posterBackgroundPositionRight",
    topLeft: "posterBackgroundPositionTopLeft",
    topRight: "posterBackgroundPositionTopRight",
    bottomLeft: "posterBackgroundPositionBottomLeft",
    bottomRight: "posterBackgroundPositionBottomRight",
  };

  return keys[position];
}

/** Swatch-sized preview (same footprint as {@link ColorInput} trigger). */
function PosterBackgroundInspectorSwatch({
  userImageId,
  canFetch,
  onOpenGallery,
  openGalleryAriaLabel,
  dimmed,
}: {
  userImageId: string | null;
  canFetch: boolean;
  onOpenGallery: () => void;
  openGalleryAriaLabel: string;
  /** True when an image is assigned but hidden on the canvas. */
  dimmed?: boolean;
}) {
  const id = userImageId?.trim() ?? "";
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!canFetch || !id) {
      queueMicrotask(() => {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }
        setPreviewUrl(null);
        setLoading(false);
      });

      return;
    }

    let cancelled = false;

    setLoading(true);

    void (async () => {
      try {
        const blob = await fetchUserImageBlob(id);

        if (cancelled) {
          return;
        }

        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(blob);

        blobUrlRef.current = objectUrl;
        setPreviewUrl(objectUrl);
      } catch {
        if (!cancelled) {
          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
          }
          setPreviewUrl(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [canFetch, id]);

  const swatchClass =
    "relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-input shadow-xs";

  const inner =
    !canFetch || !id ? (
      <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
    ) : loading && !previewUrl ? (
      <Loader2Icon
        className="size-4 animate-spin text-muted-foreground motion-reduce:animate-none"
        aria-hidden
      />
    ) : !previewUrl ? (
      <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
    ) : (
      <img
        alt=""
        src={previewUrl}
        className="absolute inset-0 size-full object-cover"
      />
    );

  if (!canFetch) {
    return (
      <div
        className={cn(swatchClass, "bg-muted/30", dimmed && "opacity-50")}
        aria-hidden
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={cn(
        swatchClass,
        "cursor-pointer bg-muted/30 outline-none transition-opacity",
        dimmed && "opacity-50",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
      aria-label={openGalleryAriaLabel}
      onClick={onOpenGallery}
    >
      {inner}
    </button>
  );
}

const USER_IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function extensionFromUserImageMime(mimeType: string): string {
  const key = mimeType.toLowerCase();

  if (USER_IMAGE_MIME_TO_EXT[key]) {
    return USER_IMAGE_MIME_TO_EXT[key];
  }

  const sub = mimeType.includes("/") ? mimeType.split("/").pop() : null;

  if (sub === "jpeg") {
    return "jpg";
  }

  return sub && /^[a-z0-9]{2,8}$/i.test(sub) ? sub.toLowerCase() : "jpg";
}

/** `displayName` is a basename; append extension from `mimeType` (aligned with gallery). */
function userImageFileNameWithExt(
  displayName: string | undefined,
  mimeType: string | undefined,
  fallbackBase: string,
): string {
  const ext = extensionFromUserImageMime(
    mimeType && mimeType.length > 0 ? mimeType : "image/jpeg",
  );
  const raw = (displayName?.trim() || fallbackBase).replace(
    /\.(jpe?g|png|gif|webp)$/i,
    "",
  );

  return `${raw}.${ext}`;
}

function posterBackgroundFileLabelFromSummary(
  found: UserImageSummary | undefined,
  fallbackBase: string,
): string {
  return userImageFileNameWithExt(
    found?.displayName,
    found?.mimeType,
    fallbackBase,
  );
}

const MIDDLE_ELLIPSIS = "...";

/**
 * Keeps start of basename and end (before extension) + full extension, e.g.
 * `VeryLongName...23.jpg`.
 */
function middleEllipsisFileName(full: string, maxChars: number): string {
  if (maxChars < 8 || full.length <= maxChars) {
    return full;
  }

  const lastDot = full.lastIndexOf(".");
  const extPart = lastDot >= 0 ? full.slice(lastDot) : "";
  const base = lastDot >= 0 ? full.slice(0, lastDot) : full;
  const maxBaseChars = maxChars - extPart.length - MIDDLE_ELLIPSIS.length;

  if (maxBaseChars < 2) {
    return `${full.slice(0, Math.max(1, maxChars - MIDDLE_ELLIPSIS.length))}${MIDDLE_ELLIPSIS}`;
  }

  if (base.length <= maxBaseChars) {
    return `${base}${extPart}`;
  }

  const tailLen = Math.max(1, Math.floor(maxBaseChars / 2));
  let headLen = maxBaseChars - tailLen;

  if (headLen < 1) {
    headLen = 1;
  }

  if (headLen + tailLen >= base.length) {
    return `${base.slice(0, headLen)}${MIDDLE_ELLIPSIS}${extPart}`;
  }

  return `${base.slice(0, headLen)}${MIDDLE_ELLIPSIS}${base.slice(-tailLen)}${extPart}`;
}

function PosterBackgroundImageNameBar({
  imageId,
  canFetch,
  onRemove,
  t,
}: {
  imageId: string;
  canFetch: boolean;
  onRemove: () => void;
  t: (key: string) => string;
}) {
  const trimmedId = imageId.trim();
  const fallbackBase = t("posterBackgroundImageNameFallback");
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const [charBudget, setCharBudget] = useState(36);

  useLayoutEffect(() => {
    const node = rowRef.current;

    if (!node || typeof ResizeObserver === "undefined") {
      return;
    }

    const measure = () => {
      const width = node.getBoundingClientRect().width;
      const reservedPx = 40;
      const textPx = Math.max(0, width - reservedPx);
      setCharBudget(Math.max(12, Math.floor(textPx / 7)));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);

    return () => {
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!trimmedId) {
      setFileLabel(null);
      setLoading(false);

      return;
    }

    if (!canFetch) {
      setFileLabel(
        userImageFileNameWithExt(undefined, undefined, fallbackBase),
      );
      setLoading(false);

      return;
    }

    let cancelled = false;

    setLoading(true);

    void (async () => {
      try {
        const list = await listUserImages();

        if (cancelled) {
          return;
        }

        const found = list.find((item) => item.id === trimmedId);

        setFileLabel(posterBackgroundFileLabelFromSummary(found, fallbackBase));
      } catch {
        if (!cancelled) {
          setFileLabel(
            userImageFileNameWithExt(undefined, undefined, fallbackBase),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canFetch, fallbackBase, trimmedId]);

  const fullLabel =
    fileLabel ?? userImageFileNameWithExt(undefined, undefined, fallbackBase);
  const displayLabel =
    loading || fileLabel == null
      ? null
      : middleEllipsisFileName(fullLabel, charBudget);

  return (
    <div
      ref={rowRef}
      className="flex min-h-9 min-w-0 flex-1 items-center gap-1"
    >
      <span
        className="min-w-0 flex-1 truncate whitespace-nowrap text-sm leading-tight text-foreground"
        title={fullLabel}
      >
        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Loader2Icon
              className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
            <span className="sr-only">{t("posterBackgroundImageLoading")}</span>
          </span>
        ) : (
          (displayLabel ?? fullLabel)
        )}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={t("posterBackgroundRemoveAria")}
        onClick={onRemove}
      >
        <Trash2 className="size-4" aria-hidden />
      </Button>
    </div>
  );
}

/** ISO edge in mm → cm label consistent with poster width/height strings in the inspector. */
function formatPosterEdgeCmFromMm(edgeMm: number): string {
  const cm = edgeMm / 10;
  return String(Math.round(cm * 100) / 100);
}

function InspectorLayerActionsMenu({
  element,
  t,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
}: {
  element: EditorElement;
  t: (key: string) => string;
  onDuplicateLayer: (elementId: string) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onOpenLayerRename: (payload: { elementId: string; draft: string }) => void;
}) {
  const layerVisible = element.visible !== false;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={t("layerActionsMenuAriaLabel")}
        >
          <EllipsisVerticalIcon className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={() => onDuplicateLayer(element.id)}>
          <Copy className="size-4" aria-hidden />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            onOpenLayerRename({ elementId: element.id, draft: element.name })
          }
        >
          <PencilLine className="size-4" aria-hidden />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onToggleLayerVisibility(element.id)}>
          {layerVisible ? (
            <EyeOff className="size-4" aria-hidden />
          ) : (
            <Eye className="size-4" aria-hidden />
          )}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => onRemoveLayer(element.id)}
        >
          <Trash2 className="size-4" aria-hidden />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type InspectorColorPickerSession = Pick<
  ColorInputProps,
  "onPickerOpen" | "onPickerDismiss"
>;

const InspectorColorPickerSessionContext =
  createContext<InspectorColorPickerSession>({});

function useInspectorColorPickerSession() {
  return useContext(InspectorColorPickerSessionContext);
}

interface InspectorPanelProps {
  project: EditorProject;
  selectedElements: EditorElement[];
  user: ApiUser | null;
  /** True while post-quiet persist countdown, or save request in flight */
  saveFooterPending: boolean;
  onExportPng: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
  onProjectFieldChange: (
    field: keyof Pick<
      EditorProject,
      | "posterWidth"
      | "posterHeight"
      | "backgroundColor"
      | "posterBackgroundUserImageId"
      | "posterBackgroundObjectFit"
      | "posterBackgroundObjectPosition"
      | "posterBackgroundImageVisible"
    >,
    value: string | number | null | boolean,
  ) => void;
  /** While any floating color picker is open; pause autosave timer resets from live drag. */
  onColorPickerOpen?: () => void;
  /** When any floating color picker closes; start persist / autosave countdown. */
  onColorPickerDismiss?: () => void;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  mapRingFrameEditor: { elementId: string; frameId: string } | null;
  onMapRingFrameEditorChange: (
    next: { elementId: string; frameId: string } | null,
  ) => void;
  onDuplicateLayer: (elementId: string) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onOpenLayerRename: (payload: { elementId: string; draft: string }) => void;
  onClearSelection: () => void;
}

export function InspectorPanel({
  project,
  selectedElements,
  user,
  saveFooterPending,
  onExportPng,
  onExportPdf,
  isExporting,
  onProjectFieldChange,
  onColorPickerOpen,
  onColorPickerDismiss,
  onPosterCanvasSizeChange,
  onElementChange,
  onConfigChange,
  mapRingFrameEditor,
  onMapRingFrameEditorChange,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
  onClearSelection,
}: InspectorPanelProps) {
  const { t } = useLocale();
  const colorPickerSessionContextValue =
    useMemo((): InspectorColorPickerSession => {
      const next: InspectorColorPickerSession = {};
      if (onColorPickerOpen != null) {
        next.onPickerOpen = onColorPickerOpen;
      }
      if (onColorPickerDismiss != null) {
        next.onPickerDismiss = onColorPickerDismiss;
      }
      return next;
    }, [onColorPickerOpen, onColorPickerDismiss]);

  const formatMatch = useMemo(
    () => matchPosterToFormatBase(project.posterWidth, project.posterHeight),
    [project.posterWidth, project.posterHeight],
  );

  const derivedFormatSelectId =
    formatMatch.kind === "format"
      ? formatMatch.spec.id
      : POSTER_PRESET_CUSTOM_ID;

  /** True while user chose "Custom" from the list but poster may still match a named preset. */
  const [customEditorOpen, setCustomEditorOpen] = useState(false);
  const [customWidthCm, setCustomWidthCm] = useState("");
  const [customHeightCm, setCustomHeightCm] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);
  const [posterBackgroundGalleryOpen, setPosterBackgroundGalleryOpen] =
    useState(false);

  const selectValue =
    customEditorOpen && derivedFormatSelectId !== POSTER_PRESET_CUSTOM_ID
      ? POSTER_PRESET_CUSTOM_ID
      : derivedFormatSelectId;

  const showCustomFields =
    customEditorOpen || derivedFormatSelectId === POSTER_PRESET_CUSTOM_ID;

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
    : derivedFormatSelectId === POSTER_PRESET_CUSTOM_ID
      ? posterWidthCmStr
      : customWidthCm;

  const customHeightFieldValue = customEditorOpen
    ? customHeightCm
    : derivedFormatSelectId === POSTER_PRESET_CUSTOM_ID
      ? posterHeightCmStr
      : customHeightCm;

  const primaryElement = selectedElements[0] ?? null;
  const multiCount = selectedElements.length;

  const hasPosterBackgroundImage = Boolean(
    project.posterBackgroundUserImageId?.trim(),
  );

  return (
    <InspectorColorPickerSessionContext.Provider
      value={colorPickerSessionContextValue}
    >
      <div
        className={cn(
          "flex h-full min-h-0 flex-col border-l border-border transition-colors bg-card text-card-foreground",
        )}
      >
        <div className="flex w-full min-w-0 shrink-0 items-center justify-end gap-2 border-b border-border px-4 py-2.5">
          <div className="min-w-0 shrink-0">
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
              <DropdownMenuContent align="end" className="min-w-40">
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
        </div>

        <ScrollArea className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col gap-4 py-4">
            {multiCount === 0 ? (
              <div className="flex flex-col gap-4 px-4">
                <div className="flex min-h-8 min-w-0 items-center gap-2">
                  <h3 className="font-semibold leading-none text-foreground">
                    {t("inspectorCanvasSection")}
                  </h3>
                </div>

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
                      const spec = findPosterFormatBaseById(id);
                      if (!spec) {
                        return;
                      }

                      const preservePortrait =
                        formatMatch.kind === "format"
                          ? formatMatch.portrait
                          : project.posterWidth <= project.posterHeight;
                      const mm = posterMmForFormatBase(spec, preservePortrait);
                      const { posterWidth, posterHeight } = mmToPosterPxPair(
                        mm.widthMm,
                        mm.heightMm,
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
                      {POSTER_FORMAT_BASES.map((spec) => (
                        <SelectItem key={spec.id} value={spec.id}>
                          {`${t(spec.i18nKey)} (${formatPosterEdgeCmFromMm(spec.shortEdgeMm)} × ${formatPosterEdgeCmFromMm(spec.longEdgeMm)} ${t("posterSizeCmUnit")})`}
                        </SelectItem>
                      ))}
                      <SelectItem value={POSTER_PRESET_CUSTOM_ID}>
                        {t("posterPresetCustom")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                {formatMatch.kind === "format" && !showCustomFields ? (
                  <StarMapBoolCheckbox
                    label={t("posterPortraitOrientationLabel")}
                    checked={formatMatch.portrait}
                    onCheckedChange={(nextPortrait) => {
                      if (formatMatch.kind !== "format") {
                        return;
                      }

                      const mm = posterMmForFormatBase(
                        formatMatch.spec,
                        nextPortrait,
                      );
                      const { posterWidth, posterHeight } = mmToPosterPxPair(
                        mm.widthMm,
                        mm.heightMm,
                      );
                      onPosterCanvasSizeChange(posterWidth, posterHeight);
                    }}
                  />
                ) : null}

                <p className="text-xs text-muted-foreground">
                  {posterWidthCmStr} × {posterHeightCmStr}{" "}
                  {t("posterSizeCmUnit")}, {project.posterWidth} ×{" "}
                  {project.posterHeight} {t("posterSizePxUnit")}
                </p>

                {showCustomFields ? (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label={t("posterCustomWidthCm")}>
                        <ShadcnInput
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={0}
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
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={0}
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

                <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

                <Field
                  label={t("posterBackgroundImageLabel")}
                  labelEnd={
                    hasPosterBackgroundImage ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                        aria-pressed={
                          project.posterBackgroundImageVisible !== false
                        }
                        aria-label={
                          project.posterBackgroundImageVisible !== false
                            ? t("posterBackgroundImageVisibilityAriaHide")
                            : t("posterBackgroundImageVisibilityAriaShow")
                        }
                        onClick={() =>
                          onProjectFieldChange(
                            "posterBackgroundImageVisible",
                            !(project.posterBackgroundImageVisible !== false),
                          )
                        }
                      >
                        {project.posterBackgroundImageVisible !== false ? (
                          <Eye className="size-4" aria-hidden />
                        ) : (
                          <EyeOff className="size-4" aria-hidden />
                        )}
                      </Button>
                    ) : null
                  }
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <PosterBackgroundInspectorSwatch
                        userImageId={project.posterBackgroundUserImageId}
                        canFetch={Boolean(user)}
                        dimmed={
                          hasPosterBackgroundImage &&
                          project.posterBackgroundImageVisible === false
                        }
                        onOpenGallery={() =>
                          setPosterBackgroundGalleryOpen(true)
                        }
                        openGalleryAriaLabel={t(
                          "posterBackgroundSwatchOpenGalleryAria",
                        )}
                      />
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        {!hasPosterBackgroundImage ? (
                          <Button
                            type="button"
                            variant="outline"
                            className="min-w-0 flex-1"
                            disabled={!user}
                            onClick={() => setPosterBackgroundGalleryOpen(true)}
                          >
                            {t("posterBackgroundChooseFromGallery")}
                          </Button>
                        ) : null}
                        {hasPosterBackgroundImage &&
                        project.posterBackgroundUserImageId ? (
                          <PosterBackgroundImageNameBar
                            imageId={project.posterBackgroundUserImageId}
                            canFetch={Boolean(user)}
                            onRemove={() => {
                              onProjectFieldChange(
                                "posterBackgroundUserImageId",
                                null,
                              );
                              onProjectFieldChange(
                                "posterBackgroundImageVisible",
                                true,
                              );
                            }}
                            t={t}
                          />
                        ) : null}
                      </div>
                    </div>
                    {!user ? (
                      <p className="text-xs text-muted-foreground">
                        {t("posterBackgroundSignInHint")}
                      </p>
                    ) : null}
                  </div>
                </Field>

                <Field label={t("posterBackgroundObjectFitLabel")}>
                  <Select
                    disabled={!hasPosterBackgroundImage}
                    value={project.posterBackgroundObjectFit}
                    onValueChange={(v) =>
                      onProjectFieldChange(
                        "posterBackgroundObjectFit",
                        v as PosterBackgroundObjectFit,
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      sideOffset={4}
                      align="start"
                      avoidCollisions={false}
                    >
                      {POSTER_BACKGROUND_OBJECT_FITS.map((fit) => (
                        <SelectItem key={fit} value={fit}>
                          {t(posterBackgroundFitTranslationKey(fit))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                {project.posterBackgroundObjectFit !== "fill" ? (
                  <Field label={t("posterBackgroundPositionLabel")}>
                    <Select
                      disabled={!hasPosterBackgroundImage}
                      value={project.posterBackgroundObjectPosition}
                      onValueChange={(v) =>
                        onProjectFieldChange(
                          "posterBackgroundObjectPosition",
                          v as PosterBackgroundObjectPosition,
                        )
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        position="popper"
                        side="bottom"
                        sideOffset={4}
                        align="start"
                        avoidCollisions={false}
                      >
                        {POSTER_BACKGROUND_OBJECT_POSITIONS.map((position) => (
                          <SelectItem key={position} value={position}>
                            {t(
                              posterBackgroundPositionTranslationKey(position),
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                ) : null}

                <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

                <Field label={t("backgroundColor")}>
                  <ColorInput
                    {...colorPickerSessionContextValue}
                    hideOpacity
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
                      <div className="flex min-h-8 min-w-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          className="size-8 shrink-0"
                          aria-label={t("inspectorClearSelectionAria")}
                          onClick={() => onClearSelection()}
                        >
                          <ArrowLeftIcon className="size-4" aria-hidden />
                        </Button>
                        <h3 className="min-w-0 flex-1 truncate font-semibold leading-none text-foreground">
                          {primaryElement.name}
                        </h3>
                        <InspectorLayerActionsMenu
                          element={primaryElement}
                          t={t}
                          onDuplicateLayer={onDuplicateLayer}
                          onRemoveLayer={onRemoveLayer}
                          onToggleLayerVisibility={onToggleLayerVisibility}
                          onOpenLayerRename={onOpenLayerRename}
                        />
                      </div>

                      {primaryElement.type !== "canvas-frame" ? (
                        <>
                          <div className="grid grid-cols-2 gap-4">
                            <Field label={t("positionX")}>
                              <CmBackedPosterPxInput
                                centerOffsetSnapMaxAbsPx={1}
                                px={elementCenterOffsetXFromPoster(
                                  primaryElement.x,
                                  primaryElement.width,
                                  project.posterWidth,
                                )}
                                onPxChange={(dxPx) =>
                                  onElementChange(primaryElement.id, {
                                    x: elementLeftFromCenterOffsetX(
                                      dxPx,
                                      primaryElement.width,
                                      project.posterWidth,
                                    ),
                                  })
                                }
                                onKeyDown={(event) =>
                                  handlePosterRoundedPxArrowKey(event, {
                                    readPx: () =>
                                      elementCenterOffsetXFromPoster(
                                        primaryElement.x,
                                        primaryElement.width,
                                        project.posterWidth,
                                      ),
                                    applyPx: (nextDxPx) =>
                                      onElementChange(primaryElement.id, {
                                        x: elementLeftFromCenterOffsetX(
                                          nextDxPx,
                                          primaryElement.width,
                                          project.posterWidth,
                                        ),
                                      }),
                                  })
                                }
                              />
                            </Field>

                            <Field label={t("positionY")}>
                              <CmBackedPosterPxInput
                                centerOffsetSnapMaxAbsPx={1}
                                px={elementCenterOffsetYFromPoster(
                                  primaryElement.y,
                                  primaryElement.height,
                                  project.posterHeight,
                                )}
                                onPxChange={(dyPx) =>
                                  onElementChange(primaryElement.id, {
                                    y: elementTopFromCenterOffsetY(
                                      dyPx,
                                      primaryElement.height,
                                      project.posterHeight,
                                    ),
                                  })
                                }
                                onKeyDown={(event) =>
                                  handlePosterRoundedPxArrowKey(event, {
                                    readPx: () =>
                                      elementCenterOffsetYFromPoster(
                                        primaryElement.y,
                                        primaryElement.height,
                                        project.posterHeight,
                                      ),
                                    applyPx: (nextDyPx) =>
                                      onElementChange(primaryElement.id, {
                                        y: elementTopFromCenterOffsetY(
                                          nextDyPx,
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
                              <CmBackedPosterPxInput
                                px={primaryElement.width}
                                onPxChange={(next) => {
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
                              <CmBackedPosterPxInput
                                px={primaryElement.height}
                                disabled={primaryIsCircleStarMap}
                                aria-disabled={primaryIsCircleStarMap}
                                onPxChange={(nh) => {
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
                                  return handlePosterRoundedPxArrowKey(event, {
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
                      {primaryElement.type === "image" && (
                        <ImageFields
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
                  </div>
                );
              })()
            ) : (
              <InspectorMultiSelectionBlock
                elements={selectedElements}
                posterWidth={project.posterWidth}
                posterHeight={project.posterHeight}
                t={t}
                onClearSelection={onClearSelection}
                onElementChange={onElementChange}
                onConfigChange={onConfigChange}
              />
            )}
          </div>
        </ScrollArea>

        <UserImageGalleryDialog
          open={posterBackgroundGalleryOpen}
          onOpenChange={setPosterBackgroundGalleryOpen}
          onSelectImage={(imageId) => {
            onProjectFieldChange("posterBackgroundUserImageId", imageId);
            onProjectFieldChange("posterBackgroundImageVisible", true);
          }}
        />

        <InspectorChangelogFooter
          saveFooterPending={saveFooterPending}
          user={user}
        />
      </div>
    </InspectorColorPickerSessionContext.Provider>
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
          {...colorPickerSessionProps}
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
          {...colorPickerSessionProps}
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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={c.mapTheme.layers["star-names"]?.fontSize ?? 11}
          pxRounding="font"
          onPxChange={(nextPx) => {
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
          {...colorPickerSessionProps}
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
          {...colorPickerSessionProps}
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
  const colorPickerSessionProps = useInspectorColorPickerSession();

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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={element.config.fontSize}
          pxRounding="font"
          onPxChange={(nextPx) =>
            onConfigChange(element.id, {
              fontSize: Math.max(1, nextPx),
            })
          }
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

function dividerInspectorColorValue(
  hexRgb: string,
  opacityPercent: number,
): string {
  const p = parseHexColor(hexRgb);
  const a = Math.min(1, Math.max(0, (opacityPercent ?? 100) / 100));
  if (!p) {
    return formatHexColor(0, 0, 0, a);
  }

  return formatHexColor(p.r, p.g, p.b, a);
}

function dividerInspectorParseColorChange(next: string): {
  color: string;
  opacity: number;
} {
  const p = parseHexColor(next);
  if (!p) {
    return { color: "#000000", opacity: 100 };
  }

  return {
    color: formatHexColor(p.r, p.g, p.b, 1),
    opacity: Math.min(100, Math.max(0, Math.round(p.a * 100))),
  };
}

function DividerFields({
  element,
  onConfigChange,
}: {
  element: DividerElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dividerShape")}>
        <SelectField
          value={element.config.lineStyle}
          onChange={(value) =>
            onConfigChange(element.id, {
              lineStyle: value === "dashed" ? "dashed" : "solid",
            })
          }
          options={[
            { value: "solid", label: t("dividerLineSolidRounded") },
            { value: "dashed", label: t("dividerLineDashedRounded") },
          ]}
        />
      </Field>

      <Field label={t("elementColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={dividerInspectorColorValue(
            element.config.color,
            element.config.opacity ?? 100,
          )}
          onChange={(next) =>
            onConfigChange(element.id, dividerInspectorParseColorChange(next))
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
  const colorPickerSessionProps = useInspectorColorPickerSession();

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("frameColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={element.config.color}
          onChange={(next) => onConfigChange(element.id, { color: next })}
        />
      </Field>

      <Field label={t("frameStrokeWidth")}>
        <CmBackedPosterPxInput
          px={element.config.strokeWidth}
          onPxChange={(nextPx) =>
            onConfigChange(element.id, {
              strokeWidth: Math.max(1, nextPx),
            })
          }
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
        <CmBackedPosterPxInput
          px={element.config.inset}
          onPxChange={(nextPx) =>
            onConfigChange(element.id, {
              inset: Math.max(0, nextPx),
            })
          }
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
        <CmBackedPosterPxInput
          px={element.config.borderRadius}
          onPxChange={(nextPx) =>
            onConfigChange(element.id, {
              borderRadius: Math.max(0, nextPx),
            })
          }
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
  const colorPickerSessionProps = useInspectorColorPickerSession();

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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={element.config.fontSize}
          pxRounding="font"
          onPxChange={(nextPx) =>
            onConfigChange(element.id, {
              fontSize: Math.max(1, nextPx),
            })
          }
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
  const colorPickerSessionProps = useInspectorColorPickerSession();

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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={element.config.fontSize}
          pxRounding="font"
          onPxChange={(nextPx) =>
            onConfigChange(element.id, {
              fontSize: Math.max(1, nextPx),
            })
          }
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={sizeU}
          pxRounding="font"
          mixedPlaceholder={
            sizeU == null ? t("inspectorMixedValues") : undefined
          }
          onPxChange={(nextPx) => patchAll({ fontSize: Math.max(1, nextPx) })}
          onKeyDown={(event) => {
            if (sizeU == null) {
              return;
            }
            return handlePosterRoundedPxArrowKey(event, {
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
  const lineStyleU = pickStr((e) => e.config.lineStyle);
  const opacityU = pickNum((e) => e.config.opacity);
  const first = elements[0];
  const mergedColorValue = dividerInspectorColorValue(
    colorU ?? first?.config.color ?? "#000000",
    opacityU ?? first?.config.opacity ?? 100,
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dividerShape")}>
        <SelectFieldMixed
          value={lineStyleU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={(value) =>
            patchAll({ lineStyle: value === "dashed" ? "dashed" : "solid" })
          }
          options={[
            { value: "solid", label: t("dividerLineSolidRounded") },
            { value: "dashed", label: t("dividerLineDashedRounded") },
          ]}
        />
      </Field>

      <Field label={t("elementColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={mergedColorValue}
          onChange={(next) => patchAll(dividerInspectorParseColorChange(next))}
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
          {...colorPickerSessionProps}
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={(next) => patchAll({ color: next })}
        />
      </Field>

      <Field label={t("frameStrokeWidth")}>
        <CmBackedPosterPxInput
          px={strokeU}
          mixedPlaceholder={
            strokeU == null ? t("inspectorMixedValues") : undefined
          }
          onPxChange={(nextPx) =>
            patchAll({ strokeWidth: Math.max(1, nextPx) })
          }
          onKeyDown={(event) => {
            if (strokeU == null) {
              return;
            }
            return handlePosterRoundedPxArrowKey(event, {
              readPx: () => strokeU,
              applyPx: (nextPx) =>
                patchAll({ strokeWidth: Math.max(1, nextPx) }),
              minPx: 1,
            });
          }}
        />
      </Field>

      <Field label={t("frameInset")}>
        <CmBackedPosterPxInput
          px={insetU}
          mixedPlaceholder={
            insetU == null ? t("inspectorMixedValues") : undefined
          }
          onPxChange={(nextPx) => patchAll({ inset: Math.max(0, nextPx) })}
          onKeyDown={(event) => {
            if (insetU == null) {
              return;
            }
            return handlePosterRoundedPxArrowKey(event, {
              readPx: () => insetU,
              applyPx: (nextPx) => patchAll({ inset: Math.max(0, nextPx) }),
              minPx: 0,
            });
          }}
        />
      </Field>

      <Field label={t("frameCornerRadius")}>
        <CmBackedPosterPxInput
          px={radiusU}
          mixedPlaceholder={
            radiusU == null ? t("inspectorMixedValues") : undefined
          }
          onPxChange={(nextPx) =>
            patchAll({ borderRadius: Math.max(0, nextPx) })
          }
          onKeyDown={(event) => {
            if (radiusU == null) {
              return;
            }
            return handlePosterRoundedPxArrowKey(event, {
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={sizeU}
          pxRounding="font"
          mixedPlaceholder={
            sizeU == null ? t("inspectorMixedValues") : undefined
          }
          onPxChange={(nextPx) => patchAll({ fontSize: Math.max(1, nextPx) })}
          onKeyDown={(event) => {
            if (sizeU == null) {
              return;
            }
            return handlePosterRoundedPxArrowKey(event, {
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
  const colorPickerSessionProps = useInspectorColorPickerSession();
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
          {...colorPickerSessionProps}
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
        <CmBackedPosterPxInput
          px={sizeU}
          pxRounding="font"
          mixedPlaceholder={
            sizeU == null ? t("inspectorMixedValues") : undefined
          }
          onPxChange={(nextPx) => patchAll({ fontSize: Math.max(1, nextPx) })}
          onKeyDown={(event) => {
            if (sizeU == null) {
              return;
            }
            return handlePosterRoundedPxArrowKey(event, {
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
  onClearSelection,
  onElementChange,
  onConfigChange,
}: {
  elements: EditorElement[];
  posterWidth: number;
  posterHeight: number;
  t: (key: string) => string;
  onClearSelection: InspectorPanelProps["onClearSelection"];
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
        <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-8 shrink-0"
            aria-label={t("inspectorClearSelectionAria")}
            onClick={() => onClearSelection()}
          >
            <ArrowLeftIcon className="size-4" aria-hidden />
          </Button>
          <h3 className="font-semibold leading-none text-foreground">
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
                <CmBackedPosterPxInput
                  centerOffsetSnapMaxAbsPx={1}
                  px={centerXU}
                  mixedPlaceholder={
                    centerXU == null ? t("inspectorMixedValues") : undefined
                  }
                  onPxChange={(dxPx) => {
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
                    return handlePosterRoundedPxArrowKey(event, {
                      readPx: () => centerXU,
                      applyPx: (nextDxPx) => {
                        for (const el of elements) {
                          onElementChange(el.id, {
                            x: elementLeftFromCenterOffsetX(
                              nextDxPx,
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
                <CmBackedPosterPxInput
                  centerOffsetSnapMaxAbsPx={1}
                  px={centerYU}
                  mixedPlaceholder={
                    centerYU == null ? t("inspectorMixedValues") : undefined
                  }
                  onPxChange={(dyPx) => {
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
                    return handlePosterRoundedPxArrowKey(event, {
                      readPx: () => centerYU,
                      applyPx: (nextDyPx) => {
                        for (const el of elements) {
                          onElementChange(el.id, {
                            y: elementTopFromCenterOffsetY(
                              nextDyPx,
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
                <CmBackedPosterPxInput
                  px={wU}
                  mixedPlaceholder={
                    wU == null ? t("inspectorMixedValues") : undefined
                  }
                  onPxChange={(next) => {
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
                    return handlePosterRoundedPxArrowKey(event, {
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
                <CmBackedPosterPxInput
                  px={hU}
                  mixedPlaceholder={
                    hU == null ? t("inspectorMixedValues") : undefined
                  }
                  disabled={allSelectedAreCircleStarMaps}
                  aria-disabled={allSelectedAreCircleStarMaps}
                  onPxChange={(nh) => {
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
                    return handlePosterRoundedPxArrowKey(event, {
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
        {sameType && layerType === "image" ? (
          <ImageFieldsMulti
            elements={elements as ImageElement[]}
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
    </div>
  );
}

function Field({
  label,
  children,
  labelEnd,
}: {
  label: string;
  children: ReactNode;
  /** Optional control aligned to the right of the label row (e.g. visibility). */
  labelEnd?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="min-w-0 flex-1 text-xs text-muted-foreground">
          {label}
        </Label>
        {labelEnd}
      </div>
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
