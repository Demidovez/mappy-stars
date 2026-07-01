import { useCallback, useMemo, useState } from "react";

import { getExportPosterSizeAddon } from "@/shared/lib/export-credit-pricing";
import { useLocale } from "@/shared/lib/i18n";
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
} from "@/shared/ui";

import { Field } from "./ui/Field";
import { INSPECTOR_DROPDOWN_IDS, useInspectorDropdownSession } from "./ui/InspectorDropdownSessionProvider";
import { StarMapBoolCheckbox } from "./ui/StarMapBoolCheckbox";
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
  const { t } = useLocale();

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

  const handleFormatSelectChange = useCallback(
    (id: string) => {
      setCustomError(null);

      if (id === POSTER_PRESET_CUSTOM_ID) {
        setCustomEditorOpen(true);
        setCustomWidthCm(posterWidthCmStr);
        setCustomHeightCm(posterHeightCmStr);
        onPosterCanvasSizeChange(project.config.width, project.config.height, POSTER_PRESET_CUSTOM_ID);

        return;
      }

      setCustomEditorOpen(false);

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

  const handleCustomWidthChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomEditorOpen(true);
    setCustomWidthCm(e.target.value);
    setCustomError(null);
  }, []);

  const handleCustomHeightChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomEditorOpen(true);
    setCustomHeightCm(e.target.value);
    setCustomError(null);
  }, []);

  const selectedPosterSizeCreditAddon = useMemo(
    () => renderPosterSizeCreditAddon(selectValue as PosterSizePresetId),
    [selectValue],
  );

  const handleApplyCustomSize = useCallback(() => {
    const wSrc = customEditorOpen ? customWidthCm : posterWidthCmStr;
    const hSrc = customEditorOpen ? customHeightCm : posterHeightCmStr;
    const w = Number.parseFloat(wSrc.replace(",", "."));
    const h = Number.parseFloat(hSrc.replace(",", "."));

    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      setCustomError(t("posterCustomCmInvalid"));

      return;
    }

    setCustomError(null);
    setCustomEditorOpen(false);

    const { posterWidth, posterHeight } = cmToPosterPxPair(w, h);

    onPosterCanvasSizeChange(posterWidth, posterHeight, POSTER_PRESET_CUSTOM_ID);
  }, [
    customEditorOpen,
    customHeightCm,
    customWidthCm,
    onPosterCanvasSizeChange,
    posterHeightCmStr,
    posterWidthCmStr,
    t,
  ]);

  return (
    <>
      <Field label={t("posterSizePresetLabel")}>
        <Select
          onOpenChange={onPosterSizeMenuOpenChange}
          onValueChange={handleFormatSelectChange}
          open={posterSizeMenuOpen}
          value={selectValue}
        >
          <SelectTrigger className="w-full">
            <SelectValue className="min-w-0 flex-1 truncate" placeholder={t("posterSizePresetLabel")} />
            {selectedPosterSizeCreditAddon ? (
              <span className="ml-auto flex shrink-0 items-center">{selectedPosterSizeCreditAddon}</span>
            ) : null}
          </SelectTrigger>
          <SelectContent align="start" avoidCollisions={false} position="popper" side="bottom" sideOffset={4}>
            <SelectItem addon={renderPosterSizeCreditAddon(POSTER_PRESET_CUSTOM_ID)} value={POSTER_PRESET_CUSTOM_ID}>
              {t("posterPresetCustom")}
            </SelectItem>
            {POSTER_FORMAT_BASES.map((spec) => (
              <SelectItem addon={renderPosterSizeCreditAddon(spec.id)} key={spec.id} value={spec.id}>
                {`${t(spec.i18nKey)} (${formatPosterEdgeCmFromMm(spec.shortEdgeMm)} × ${formatPosterEdgeCmFromMm(spec.longEdgeMm)} ${t("posterSizeCmUnit")})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {formatMatch.kind === "format" && !showCustomFields ? (
        <StarMapBoolCheckbox
          checked={formatMatch.portrait}
          label={t("posterPortraitOrientationLabel")}
          onCheckedChange={handlePortraitChange}
        />
      ) : null}

      <p className="text-xs text-muted-foreground">
        {posterWidthCmStr} × {posterHeightCmStr} {t("posterSizeCmUnit")}, {project.config.width} ×{" "}
        {project.config.height} {t("posterSizePxUnit")}
      </p>

      {showCustomFields ? (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-4">
            <Field label={t("posterCustomWidthCm")}>
              <ShadcnInput
                inputMode="decimal"
                min={0}
                onChange={handleCustomWidthChange}
                step="any"
                type="number"
                value={customWidthFieldValue}
              />
            </Field>
            <Field label={t("posterCustomHeightCm")}>
              <ShadcnInput
                inputMode="decimal"
                min={0}
                onChange={handleCustomHeightChange}
                step="any"
                type="number"
                value={customHeightFieldValue}
              />
            </Field>
          </div>
          <Button className="self-start" onClick={handleApplyCustomSize} size="sm" type="button" variant="secondary">
            {t("posterCustomApply")}
          </Button>
          {customError ? <p className="text-xs text-destructive">{customError}</p> : null}
        </div>
      ) : null}
    </>
  );
};
