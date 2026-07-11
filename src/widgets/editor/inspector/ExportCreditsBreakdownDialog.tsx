"use client";

import { type ReactNode, useCallback, useMemo } from "react";

import {
  calculateExportCreditCost,
  CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON,
  DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON,
  EXPORT_BASE_CREDIT_COST,
  getExportFormatAddon,
  getExportPosterSizeAddon,
  type PosterSizePresetId,
} from "@/shared/lib/export-credit-pricing";
import { applyTemplate } from "@/shared/lib/format-marketing-pricing";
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

import { useExportCreditInspectorNavigation } from "./ExportCreditInspectorNavigationContext";
import { CANVAS_FRAME_TYPE_LABEL_KEYS } from "./utils/canvas-frame-type-options";

import type { ExportCreditInspectorFeature } from "./inspector-section-targets";

type ExportCreditsBreakdownDialogProps = {
  open: boolean;
  posterSizePresetId: PosterSizePresetId;
  usesCanvasFrameNineSlice: boolean;
  usesDividerCustomShape: boolean;
  onOpenChange: (open: boolean) => void;
};

const BREAKDOWN_SECTION_CLASS = "flex flex-col gap-3 rounded-[24px] bg-[#00373e]/8 px-4 py-4 dark:bg-foreground/10";

const BREAKDOWN_ROW_CLASS =
  "flex items-center justify-between gap-4 text-[15px] leading-snug tracking-[0.3px] text-muted-foreground";

const BREAKDOWN_TOTAL_ROW_CLASS = "font-medium text-foreground";

function formatPosterSizePresetLabel(posterSizePresetId: PosterSizePresetId): string {
  if (posterSizePresetId === POSTER_PRESET_CUSTOM_ID) {
    return "Custom (cm)";
  }

  const spec = findPosterFormatBaseById(posterSizePresetId);

  return spec ? spec.label : posterSizePresetId;
}

type BreakdownAmountProps = {
  amount: number;
  emphasized?: boolean;
};

const BreakdownAmount = ({ amount, emphasized = false }: BreakdownAmountProps) => {
  return (
    <span className={cn("inline-flex items-center gap-1 tabular-nums", emphasized && "font-semibold text-foreground")}>
      <CreditsIcon className="size-3.5 shrink-0" />
      <span>
        {applyTemplate("{{count}} credits", {
          count: amount.toLocaleString(),
        })}
      </span>
    </span>
  );
};

const BREAKDOWN_LINK_CLASS =
  "cursor-pointer text-left underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm";

type BreakdownFeatureLinkProps = {
  children: ReactNode;
  feature: ExportCreditInspectorFeature;
  navigation: ReturnType<typeof useExportCreditInspectorNavigation>;
  onClose: () => void;
};

const BreakdownFeatureLink = ({ children, feature, navigation, onClose }: BreakdownFeatureLinkProps) => {
  const handleClick = useCallback(() => {
    onClose();
    navigation?.navigateToExportCreditFeature(feature);
  }, [feature, navigation, onClose]);

  if (navigation === null) {
    return <span>{children}</span>;
  }

  return (
    <button className={BREAKDOWN_LINK_CLASS} onClick={handleClick} type="button">
      {children}
    </button>
  );
};

export const ExportCreditsBreakdownDialog = ({
  open,
  onOpenChange,
  posterSizePresetId,
  usesCanvasFrameNineSlice,
  usesDividerCustomShape,
}: ExportCreditsBreakdownDialogProps) => {
  const navigation = useExportCreditInspectorNavigation();
  const posterSizeLabel = useMemo(() => formatPosterSizePresetLabel(posterSizePresetId), [posterSizePresetId]);

  const breakdown = useMemo(() => {
    const sizeAddon = getExportPosterSizeAddon(posterSizePresetId);
    const pdfAddon = getExportFormatAddon("pdf");
    const dividerCustomShapeAddon = usesDividerCustomShape ? DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON : 0;
    const canvasFrameNineSliceAddon = usesCanvasFrameNineSlice ? CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON : 0;

    return {
      canvasFrameNineSliceAddon,
      dividerCustomShapeAddon,
      sizeAddon,
      pdfAddon,
      pngTotal: calculateExportCreditCost({
        format: "png",
        posterSizePresetId,
        usesCanvasFrameNineSlice,
        usesDividerCustomShape,
      }),
      pdfTotal: calculateExportCreditCost({
        format: "pdf",
        posterSizePresetId,
        usesCanvasFrameNineSlice,
        usesDividerCustomShape,
      }),
    };
  }, [posterSizePresetId, usesCanvasFrameNineSlice, usesDividerCustomShape]);

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Dialog modal={false} onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className={cn(APP_DIALOG_SHELL_CLASS, "gap-6 ring-0")}
        data-app-dialog
        persistentBackdrop
        showCloseButton={false}
        showOverlay={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>Export credit cost</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            Credits are charged once when you download a print-ready file. Editing your poster in the browser is free.
          </DialogDescription>
        </DialogHeader>

        <div className={BREAKDOWN_SECTION_CLASS}>
          <div className={BREAKDOWN_ROW_CLASS}>
            <span>Base export</span>
            <BreakdownAmount amount={EXPORT_BASE_CREDIT_COST} />
          </div>

          <div className={BREAKDOWN_ROW_CLASS}>
            <BreakdownFeatureLink feature="poster-size" navigation={navigation} onClose={handleClose}>
              {applyTemplate("Poster size: {{size}}", {
                size: posterSizeLabel,
              })}
            </BreakdownFeatureLink>
            {breakdown.sizeAddon > 0 ? (
              <span className="tabular-nums">
                {applyTemplate("+{{count}}", {
                  count: breakdown.sizeAddon.toLocaleString(),
                })}
              </span>
            ) : (
              <span>included</span>
            )}
          </div>

          {breakdown.dividerCustomShapeAddon > 0 ? (
            <div className={BREAKDOWN_ROW_CLASS}>
              <BreakdownFeatureLink feature="divider-custom-shape" navigation={navigation} onClose={handleClose}>
                Custom shape divider
              </BreakdownFeatureLink>
              <span className="tabular-nums">
                {applyTemplate("+{{count}}", {
                  count: breakdown.dividerCustomShapeAddon.toLocaleString(),
                })}
              </span>
            </div>
          ) : null}

          {breakdown.canvasFrameNineSliceAddon > 0 ? (
            <div className={BREAKDOWN_ROW_CLASS}>
              <BreakdownFeatureLink feature="canvas-frame-nine-slice" navigation={navigation} onClose={handleClose}>
                {CANVAS_FRAME_TYPE_LABEL_KEYS["nine-slice"]}
              </BreakdownFeatureLink>
              <span className="tabular-nums">
                {applyTemplate("+{{count}}", {
                  count: breakdown.canvasFrameNineSliceAddon.toLocaleString(),
                })}
              </span>
            </div>
          ) : null}
        </div>

        <div className={BREAKDOWN_SECTION_CLASS}>
          <p className="text-[15px] font-medium tracking-[0.3px] text-foreground">Total per format</p>

          <div className={cn(BREAKDOWN_ROW_CLASS, BREAKDOWN_TOTAL_ROW_CLASS)}>
            <span>PNG</span>
            <BreakdownAmount amount={breakdown.pngTotal} emphasized />
          </div>

          <div className={cn(BREAKDOWN_ROW_CLASS, BREAKDOWN_TOTAL_ROW_CLASS)}>
            <span>
              PDF
              {breakdown.pdfAddon > 0 ? (
                <span className="ml-1 font-normal text-muted-foreground">
                  {applyTemplate("(+{{count}})", {
                    count: breakdown.pdfAddon.toLocaleString(),
                  })}
                </span>
              ) : null}
            </span>
            <BreakdownAmount amount={breakdown.pdfTotal} emphasized />
          </div>
        </div>

        <p className="text-center text-sm leading-snug tracking-[0.2px] text-muted-foreground sm:text-left">
          The number on the Download button is the PNG price for your current poster size.
        </p>

        <DialogFooter className="mx-auto w-full max-w-[420px] sm:mx-0">
          <PrimaryButton className="min-w-0! w-full text-[17px]!" onClick={handleClose} type="button">
            Got it
          </PrimaryButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
