"use client";

import { useCallback } from "react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";
import {
  APP_DIALOG_DESCRIPTION_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import type { StarMapShape } from "@/shared/lib/star-map-config";

type StarMapFrameUnavailableDialogProps = {
  open: boolean;
  /** Map shape the user is on — the copy names it. */
  shape: StarMapShape;
  onOpenChange: (open: boolean) => void;
};

/**
 * Shown when the user picks "Custom frame" while no custom frames exist for the current map
 * shape (the type select keeps its previous value — see StarMapFields.handleFrameTypeChange).
 */
export const StarMapFrameUnavailableDialog = ({ onOpenChange, open, shape }: StarMapFrameUnavailableDialogProps) => {
  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const shapeLabel = shape === "rect" ? "rectangular" : "circular";

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS}>
        <DialogHeader className="gap-3 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>No custom frames for this shape yet</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            We don&apos;t have custom frames for {shapeLabel} star maps yet. Meanwhile, you can add an Image element and
            upload your own frame image — it works just as well.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-auto w-full max-w-[420px] sm:mx-0">
          <PrimaryButton className="min-w-0! w-full text-[17px]!" onClick={handleClose} type="button">
            Got it
          </PrimaryButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
