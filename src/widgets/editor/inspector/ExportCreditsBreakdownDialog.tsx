"use client";

import { useCallback, useMemo } from "react";

import {
  calculateExportCreditCost,
  DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON,
  EXPORT_BASE_CREDIT_COST,
  getExportFormatAddon,
  getExportPosterSizeAddon,
  type PosterSizePresetId,
} from "@/shared/lib/export-credit-pricing";
import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
import { useLocale } from "@/shared/lib/i18n";
import { findPosterFormatBaseById, POSTER_PRESET_CUSTOM_ID } from "@/shared/lib/poster-print";
import { cn } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";
import { CreditsIcon } from "@/shared/ui/CreditsIcon";
import {
  APP_DIALOG_DESCRIPTION_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

type ExportCreditsBreakdownDialogProps = {
  open: boolean;
  posterSizePresetId: PosterSizePresetId;
  usesDividerCustomShape: boolean;
  onOpenChange: (open: boolean) => void;
};

const BREAKDOWN_SECTION_CLASS = "flex flex-col gap-3 rounded-[24px] bg-[#00373e]/8 px-4 py-4";

const BREAKDOWN_ROW_CLASS =
  "flex items-center justify-between gap-4 text-[15px] leading-snug tracking-[0.3px] text-muted-foreground";

const BREAKDOWN_TOTAL_ROW_CLASS = "font-medium text-foreground";

function formatPosterSizePresetLabel(posterSizePresetId: PosterSizePresetId, t: (key: string) => string): string {
  if (posterSizePresetId === POSTER_PRESET_CUSTOM_ID) {
    return t("posterPresetCustom");
  }

  const spec = findPosterFormatBaseById(posterSizePresetId);

  return spec ? t(spec.i18nKey) : posterSizePresetId;
}

type BreakdownAmountProps = {
  amount: number;
  emphasized?: boolean;
  t: (key: string) => string;
};

const BreakdownAmount = ({ amount, emphasized = false, t }: BreakdownAmountProps) => {
  return (
    <span className={cn("inline-flex items-center gap-1 tabular-nums", emphasized && "font-semibold text-foreground")}>
      <CreditsIcon className="size-3.5 shrink-0" />
      <span>
        {applyTemplate(t("exportCreditsInfoLineCredits"), {
          count: amount.toLocaleString(),
        })}
      </span>
    </span>
  );
};

export const ExportCreditsBreakdownDialog = ({
  open,
  onOpenChange,
  posterSizePresetId,
  usesDividerCustomShape,
}: ExportCreditsBreakdownDialogProps) => {
  const { t } = useLocale();
  const posterSizeLabel = useMemo(() => formatPosterSizePresetLabel(posterSizePresetId, t), [posterSizePresetId, t]);

  const breakdown = useMemo(() => {
    const sizeAddon = getExportPosterSizeAddon(posterSizePresetId);
    const pdfAddon = getExportFormatAddon("pdf");
    const dividerCustomShapeAddon = usesDividerCustomShape ? DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON : 0;

    return {
      dividerCustomShapeAddon,
      sizeAddon,
      pdfAddon,
      pngTotal: calculateExportCreditCost({ format: "png", posterSizePresetId, usesDividerCustomShape }),
      pdfTotal: calculateExportCreditCost({ format: "pdf", posterSizePresetId, usesDividerCustomShape }),
    };
  }, [posterSizePresetId, usesDividerCustomShape]);

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Dialog modal={false} onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className={cn(APP_DIALOG_SHELL_CLASS, "gap-6 ring-0")}
        persistentBackdrop
        showCloseButton={false}
        showOverlay={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{t("exportCreditsInfoTitle")}</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            {t("exportCreditsInfoDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className={BREAKDOWN_SECTION_CLASS}>
          <div className={BREAKDOWN_ROW_CLASS}>
            <span>{t("exportCreditsInfoBase")}</span>
            <BreakdownAmount amount={EXPORT_BASE_CREDIT_COST} t={t} />
          </div>

          <div className={BREAKDOWN_ROW_CLASS}>
            <span>
              {applyTemplate(t("exportCreditsInfoPosterSize"), {
                size: posterSizeLabel,
              })}
            </span>
            {breakdown.sizeAddon > 0 ? (
              <span className="tabular-nums">
                {applyTemplate(t("exportCreditsInfoAddon"), {
                  count: breakdown.sizeAddon.toLocaleString(),
                })}
              </span>
            ) : (
              <span>{t("exportCreditsInfoIncluded")}</span>
            )}
          </div>

          {breakdown.dividerCustomShapeAddon > 0 ? (
            <div className={BREAKDOWN_ROW_CLASS}>
              <span>{t("exportCreditsInfoDividerCustomShape")}</span>
              <span className="tabular-nums">
                {applyTemplate(t("exportCreditsInfoAddon"), {
                  count: breakdown.dividerCustomShapeAddon.toLocaleString(),
                })}
              </span>
            </div>
          ) : null}
        </div>

        <div className={BREAKDOWN_SECTION_CLASS}>
          <p className="text-[15px] font-medium tracking-[0.3px] text-foreground">
            {t("exportCreditsInfoFormatSection")}
          </p>

          <div className={cn(BREAKDOWN_ROW_CLASS, BREAKDOWN_TOTAL_ROW_CLASS)}>
            <span>{t("exportCreditsInfoPng")}</span>
            <BreakdownAmount amount={breakdown.pngTotal} emphasized t={t} />
          </div>

          <div className={cn(BREAKDOWN_ROW_CLASS, BREAKDOWN_TOTAL_ROW_CLASS)}>
            <span>
              {t("exportCreditsInfoPdf")}
              {breakdown.pdfAddon > 0 ? (
                <span className="ml-1 font-normal text-muted-foreground">
                  {applyTemplate(t("exportCreditsInfoPdfAddonNote"), {
                    count: breakdown.pdfAddon.toLocaleString(),
                  })}
                </span>
              ) : null}
            </span>
            <BreakdownAmount amount={breakdown.pdfTotal} emphasized t={t} />
          </div>
        </div>

        <p className="text-center text-sm leading-snug tracking-[0.2px] text-muted-foreground sm:text-left">
          {t("exportCreditsInfoFootnote")}
        </p>

        <DialogFooter className="mx-auto w-full max-w-[420px] sm:mx-0">
          <PrimaryButton className="min-w-0! w-full text-[17px]!" onClick={handleClose} type="button">
            {t("exportCreditsInfoGotIt")}
          </PrimaryButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
