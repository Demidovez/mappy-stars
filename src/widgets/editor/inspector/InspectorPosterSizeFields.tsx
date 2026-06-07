import { useCallback, useMemo, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";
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
import {
  Button,
  Input as ShadcnInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

import { Field } from "./ui/Field";
import { StarMapBoolCheckbox } from "./ui/StarMapBoolCheckbox";
import { formatPosterEdgeCmFromMm } from "./utils/poster-labels";

import type { EditorProject } from "@/entities/project";

type InspectorPosterSizeFieldsProps = {
  project: EditorProject;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
};

export function InspectorPosterSizeFields({ project, onPosterCanvasSizeChange }: InspectorPosterSizeFieldsProps) {
  const { t } = useLocale();

  const formatMatch = useMemo(
    () => matchPosterToFormatBase(project.posterWidth, project.posterHeight),
    [project.posterWidth, project.posterHeight],
  );

  const derivedFormatSelectId = formatMatch.kind === "format" ? formatMatch.spec.id : POSTER_PRESET_CUSTOM_ID;
  /** True while user chose "Custom" from the list but poster may still match a named preset. */
  const [customEditorOpen, setCustomEditorOpen] = useState(false);
  const [customWidthCm, setCustomWidthCm] = useState("");
  const [customHeightCm, setCustomHeightCm] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const selectValue =
    customEditorOpen && derivedFormatSelectId !== POSTER_PRESET_CUSTOM_ID
      ? POSTER_PRESET_CUSTOM_ID
      : derivedFormatSelectId;

  const showCustomFields = customEditorOpen || derivedFormatSelectId === POSTER_PRESET_CUSTOM_ID;

  const posterWidthCmStr = useMemo(
    () => String(Math.round((project.posterWidth / POSTER_PX_PER_CM) * 100) / 100),
    [project.posterWidth],
  );

  const posterHeightCmStr = useMemo(
    () => String(Math.round((project.posterHeight / POSTER_PX_PER_CM) * 100) / 100),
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

  const handleFormatSelectChange = useCallback(
    (id: string) => {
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
        formatMatch.kind === "format" ? formatMatch.portrait : project.posterWidth <= project.posterHeight;

      const mm = posterMmForFormatBase(spec, preservePortrait);
      const { posterWidth, posterHeight } = mmToPosterPxPair(mm.widthMm, mm.heightMm);

      onPosterCanvasSizeChange(posterWidth, posterHeight);
    },
    [
      formatMatch,
      onPosterCanvasSizeChange,
      posterHeightCmStr,
      posterWidthCmStr,
      project.posterHeight,
      project.posterWidth,
    ],
  );

  const handlePortraitChange = useCallback(
    (nextPortrait: boolean) => {
      if (formatMatch.kind !== "format") {
        return;
      }

      const mm = posterMmForFormatBase(formatMatch.spec, nextPortrait);
      const { posterWidth, posterHeight } = mmToPosterPxPair(mm.widthMm, mm.heightMm);

      onPosterCanvasSizeChange(posterWidth, posterHeight);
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

    onPosterCanvasSizeChange(posterWidth, posterHeight);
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
        <Select value={selectValue} onValueChange={handleFormatSelectChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={t("posterSizePresetLabel")} />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" sideOffset={4} align="start" avoidCollisions={false}>
            {POSTER_FORMAT_BASES.map((spec) => (
              <SelectItem key={spec.id} value={spec.id}>
                {`${t(spec.i18nKey)} (${formatPosterEdgeCmFromMm(spec.shortEdgeMm)} × ${formatPosterEdgeCmFromMm(spec.longEdgeMm)} ${t("posterSizeCmUnit")})`}
              </SelectItem>
            ))}
            <SelectItem value={POSTER_PRESET_CUSTOM_ID}>{t("posterPresetCustom")}</SelectItem>
          </SelectContent>
        </Select>
      </Field>

      {formatMatch.kind === "format" && !showCustomFields ? (
        <StarMapBoolCheckbox
          label={t("posterPortraitOrientationLabel")}
          checked={formatMatch.portrait}
          onCheckedChange={handlePortraitChange}
        />
      ) : null}

      <p className="text-xs text-muted-foreground">
        {posterWidthCmStr} × {posterHeightCmStr} {t("posterSizeCmUnit")}, {project.posterWidth} × {project.posterHeight}{" "}
        {t("posterSizePxUnit")}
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
                onChange={handleCustomWidthChange}
              />
            </Field>
            <Field label={t("posterCustomHeightCm")}>
              <ShadcnInput
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                value={customHeightFieldValue}
                onChange={handleCustomHeightChange}
              />
            </Field>
          </div>
          <Button type="button" variant="secondary" size="sm" className="self-start" onClick={handleApplyCustomSize}>
            {t("posterCustomApply")}
          </Button>
          {customError ? <p className="text-xs text-destructive">{customError}</p> : null}
        </div>
      ) : null}
    </>
  );
}
