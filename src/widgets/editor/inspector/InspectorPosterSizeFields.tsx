import { LockIcon, LockOpenIcon, TriangleAlertIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { getExportPosterSizeAddon } from "@/shared/lib/export-credit-pricing";
import {
  cmToPosterPxPair,
  findPosterFormatBaseById,
  matchPosterToFormatBase,
  mmToPosterPxPair,
  POSTER_FORMAT_BASES,
  POSTER_PRESET_CUSTOM_ID,
  POSTER_PX_PER_CM,
  posterMmForFormatBase,
} from "@/shared/lib/poster-print";
import {
  Button,
  MenuItemCreditAddon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Input as ShadcnInput,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/ui";

import { Field } from "./ui/Field";
import { INSPECTOR_DROPDOWN_IDS } from "./ui/InspectorDropdownSessionProvider";
import { StarMapBoolCheckbox } from "./ui/StarMapBoolCheckbox";
import { useInspectorDropdownSession } from "./ui/useInspectorDropdownSession";
import { resolveDisplayCustomHeightLocked } from "./utils/display-custom-height-lock";
import { formatPosterEdgeCmFromMm } from "./utils/poster-labels";

import type { EditorProject } from "@/entities/project";
import type { PosterSizePresetId } from "@/shared/lib/export-credit-pricing";

type InspectorPosterSizeFieldsProps = {
  project: EditorProject;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number, posterSizePresetId: PosterSizePresetId) => void;
};

function resolvePosterSizeSelectValue(
  customEditorOpen: boolean,
  hasExplicitCustomPreset: boolean,
  derivedFormatSelectId: string,
): string {
  if (customEditorOpen || hasExplicitCustomPreset) {
    return POSTER_PRESET_CUSTOM_ID;
  }

  return derivedFormatSelectId;
}

function resolveCustomCmFieldValue(params: {
  customEditorOpen: boolean;
  customValue: string;
  derivedFormatSelectId: string;
  posterCmStr: string;
}): string {
  if (params.customEditorOpen) {
    return params.customValue;
  }

  if (params.derivedFormatSelectId === POSTER_PRESET_CUSTOM_ID) {
    return params.posterCmStr;
  }

  return params.customValue;
}

function renderPosterSizeCreditAddon(posterSizePresetId: PosterSizePresetId) {
  const sizeAddon = getExportPosterSizeAddon(posterSizePresetId);

  return sizeAddon > 0 ? <MenuItemCreditAddon amount={sizeAddon} /> : null;
}

export const InspectorPosterSizeFields = ({ project, onPosterCanvasSizeChange }: InspectorPosterSizeFieldsProps) => {
  const { onOpenChange: onPosterSizeMenuOpenChange, open: posterSizeMenuOpen } = useInspectorDropdownSession(
    INSPECTOR_DROPDOWN_IDS.posterSize,
  );

  const formatMatch = useMemo(
    () => matchPosterToFormatBase(project.config.width, project.config.height),
    [project.config.width, project.config.height],
  );

  const derivedFormatSelectId = formatMatch.kind === "format" ? formatMatch.spec.id : POSTER_PRESET_CUSTOM_ID;
  const hasExplicitCustomPreset = project.config.posterSizePresetId === POSTER_PRESET_CUSTOM_ID;
  /** True while user chose "Custom" from the list but poster may still match a named preset. */
  const [customEditorOpen, setCustomEditorOpen] = useState(false);
  const [customWidthCm, setCustomWidthCm] = useState("");
  const [customHeightCm, setCustomHeightCm] = useState("");
  const [customHeightLocked, setCustomHeightLocked] = useState(true);
  const [heightLockUserTouched, setHeightLockUserTouched] = useState(false);
  const [customError, setCustomError] = useState<null | string>(null);
  // Display: infer from current dimensions so the selector matches the poster size readout.
  // Pricing still uses posterSizePresetId (explicit Custom stays Custom even when dims match A4).
  const selectValue = resolvePosterSizeSelectValue(customEditorOpen, hasExplicitCustomPreset, derivedFormatSelectId);
  const showCustomFields = customEditorOpen || hasExplicitCustomPreset;

  const posterWidthCmStr = useMemo(
    () => String(Math.round((project.config.width / POSTER_PX_PER_CM) * 100) / 100),
    [project.config.width],
  );

  const posterHeightCmStr = useMemo(
    () => String(Math.round((project.config.height / POSTER_PX_PER_CM) * 100) / 100),
    [project.config.height],
  );

  const customWidthFieldValue = resolveCustomCmFieldValue({
    customEditorOpen,
    customValue: customWidthCm,
    derivedFormatSelectId,
    posterCmStr: posterWidthCmStr,
  });

  const customHeightFieldValue = resolveCustomCmFieldValue({
    customEditorOpen,
    customValue: customHeightCm,
    derivedFormatSelectId,
    posterCmStr: posterHeightCmStr,
  });

  const displayCustomHeightLocked = resolveDisplayCustomHeightLocked({
    showCustomFields,
    customEditorOpen,
    posterWidthCmStr,
    posterHeightCmStr,
    heightLockUserTouched,
    customHeightLocked,
  });

  const handleFormatSelectChange = useCallback(
    (id: string) => {
      setCustomError(null);
      setHeightLockUserTouched(false);

      if (id === POSTER_PRESET_CUSTOM_ID) {
        setCustomEditorOpen(true);
        setCustomHeightLocked(posterWidthCmStr === posterHeightCmStr);
        setCustomWidthCm(posterWidthCmStr);
        setCustomHeightCm(posterWidthCmStr);
        onPosterCanvasSizeChange(project.config.width, project.config.height, POSTER_PRESET_CUSTOM_ID);

        return;
      }

      setCustomEditorOpen(false);
      setCustomHeightLocked(true);

      const spec = findPosterFormatBaseById(id);

      if (!spec) {
        return;
      }

      const preservePortrait =
        formatMatch.kind === "format" ? formatMatch.portrait : project.config.width <= project.config.height;

      const mm = posterMmForFormatBase(spec, preservePortrait);
      const { posterWidth, posterHeight } = mmToPosterPxPair(mm.widthMm, mm.heightMm);

      onPosterCanvasSizeChange(posterWidth, posterHeight, spec.id);
    },
    [
      formatMatch,
      onPosterCanvasSizeChange,
      posterHeightCmStr,
      posterWidthCmStr,
      project.config.height,
      project.config.width,
    ],
  );

  const handlePortraitChange = useCallback(
    (nextPortrait: boolean) => {
      if (formatMatch.kind !== "format") {
        return;
      }

      const mm = posterMmForFormatBase(formatMatch.spec, nextPortrait);
      const { posterWidth, posterHeight } = mmToPosterPxPair(mm.widthMm, mm.heightMm);

      onPosterCanvasSizeChange(posterWidth, posterHeight, formatMatch.spec.id);
    },
    [formatMatch, onPosterCanvasSizeChange],
  );

  const handleCustomWidthChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextWidth = e.target.value;

      setCustomEditorOpen(true);
      setCustomWidthCm(nextWidth);
      setCustomError(null);

      if (displayCustomHeightLocked) {
        setCustomHeightCm(nextWidth);
      }
    },
    [displayCustomHeightLocked],
  );

  const handleCustomHeightChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomEditorOpen(true);
    setCustomHeightCm(e.target.value);
    setCustomError(null);
  }, []);

  const handleToggleCustomHeightLock = useCallback(() => {
    setHeightLockUserTouched(true);
    setCustomHeightLocked((locked) => {
      if (locked) {
        return false;
      }

      const widthSrc = customEditorOpen ? customWidthCm : posterWidthCmStr;

      setCustomHeightCm(widthSrc);

      return true;
    });
    setCustomError(null);
  }, [customEditorOpen, customWidthCm, posterWidthCmStr]);

  const selectedPosterSizeCreditAddon = useMemo(
    () => renderPosterSizeCreditAddon(selectValue as PosterSizePresetId),
    [selectValue],
  );

  const handleApplyCustomSize = useCallback(() => {
    const wSrc = customEditorOpen ? customWidthCm : posterWidthCmStr;
    const hSrc = displayCustomHeightLocked ? wSrc : customEditorOpen ? customHeightCm : posterHeightCmStr;
    const w = Number.parseFloat(wSrc.replace(",", "."));
    const h = Number.parseFloat(hSrc.replace(",", "."));

    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      setCustomError("Enter positive numbers for width and height.");

      return;
    }

    setCustomError(null);
    setCustomEditorOpen(false);
    setHeightLockUserTouched(false);
    setCustomHeightLocked(w === h);

    const { posterWidth, posterHeight } = cmToPosterPxPair(w, h);

    onPosterCanvasSizeChange(posterWidth, posterHeight, POSTER_PRESET_CUSTOM_ID);
  }, [
    customEditorOpen,
    customHeightCm,
    displayCustomHeightLocked,
    customWidthCm,
    onPosterCanvasSizeChange,
    posterHeightCmStr,
    posterWidthCmStr,
  ]);

  return (
    <>
      <Field label="Poster size">
        <Select
          onOpenChange={onPosterSizeMenuOpenChange}
          onValueChange={handleFormatSelectChange}
          open={posterSizeMenuOpen}
          value={selectValue}
        >
          <SelectTrigger className="w-full">
            <SelectValue className="min-w-0 flex-1 truncate" placeholder="Poster size" />
            {selectedPosterSizeCreditAddon ? (
              <span className="ml-auto flex shrink-0 items-center">{selectedPosterSizeCreditAddon}</span>
            ) : null}
          </SelectTrigger>
          <SelectContent align="start" avoidCollisions={false} position="popper" side="bottom" sideOffset={4}>
            <SelectItem addon={renderPosterSizeCreditAddon(POSTER_PRESET_CUSTOM_ID)} value={POSTER_PRESET_CUSTOM_ID}>
              Custom (cm)
            </SelectItem>
            {POSTER_FORMAT_BASES.map((spec) => (
              <SelectItem addon={renderPosterSizeCreditAddon(spec.id)} key={spec.id} value={spec.id}>
                {`${spec.label} (${formatPosterEdgeCmFromMm(spec.shortEdgeMm)} × ${formatPosterEdgeCmFromMm(spec.longEdgeMm)} ${"cm"})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {formatMatch.kind === "format" && !showCustomFields ? (
        <StarMapBoolCheckbox
          checked={formatMatch.portrait}
          label="Portrait orientation"
          onCheckedChange={handlePortraitChange}
        />
      ) : null}

      <p className="text-xs text-muted-foreground">
        {posterWidthCmStr} × {posterHeightCmStr} cm, {project.config.width} × {project.config.height} px
      </p>

      {showCustomFields ? (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 items-end gap-4">
            <Field label="Width (cm)" labelEnd={<span aria-hidden className="size-6 shrink-0" />}>
              <ShadcnInput
                inputMode="decimal"
                min={0}
                onChange={handleCustomWidthChange}
                step="any"
                type="number"
                value={customWidthFieldValue}
              />
            </Field>
            <Field
              label="Height (cm)"
              labelEnd={
                <Button
                  aria-label={displayCustomHeightLocked ? "Unlock height" : "Lock height to match width"}
                  className="size-6 shrink-0 text-muted-foreground"
                  onClick={handleToggleCustomHeightLock}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  {displayCustomHeightLocked ? (
                    <LockIcon aria-hidden className="size-3.5" />
                  ) : (
                    <LockOpenIcon aria-hidden className="size-3.5" />
                  )}
                </Button>
              }
            >
              <ShadcnInput
                disabled={displayCustomHeightLocked}
                inputMode="decimal"
                min={0}
                onChange={handleCustomHeightChange}
                step="any"
                type="number"
                value={customHeightFieldValue}
              />
            </Field>
          </div>
          <div className="flex items-center gap-2">
            <Button className="self-start" onClick={handleApplyCustomSize} size="sm" type="button" variant="secondary">
              Apply size
            </Button>
            {!displayCustomHeightLocked ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    aria-label="Non-standard poster size warning"
                    className="inline-flex size-8 shrink-0 cursor-default items-center justify-center text-amber-600"
                    role="img"
                    tabIndex={-1}
                  >
                    <TriangleAlertIcon aria-hidden className="size-4" />
                  </span>
                </TooltipTrigger>
                <TooltipContent
                  avoidCollisions={false}
                  className="max-w-56 rounded-xl leading-snug"
                  side="top"
                  sideOffset={2}
                >
                  With non-standard sizes, some elements may have artifacts.
                </TooltipContent>
              </Tooltip>
            ) : null}
          </div>
          {customError ? <p className="text-xs text-destructive">{customError}</p> : null}
        </div>
      ) : null}
    </>
  );
};
