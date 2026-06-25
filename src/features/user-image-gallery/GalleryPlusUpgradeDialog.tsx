import { usePlusUpgradeDialog } from "@/shared/hooks/usePlusUpgradeDialog";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  PrimaryButtonContent,
} from "@/shared/ui";
import { checkoutPassiveClass } from "@/widgets/editor/ui/buy-credits-modal-constants";
import {
  APP_DIALOG_CANCEL_BUTTON_CLASS,
  APP_DIALOG_DESCRIPTION_CLASS,
  APP_DIALOG_PRIMARY_BUTTON_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";

type GalleryPlusUpgradeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const GalleryPlusUpgradeDialog = ({ open, onOpenChange }: GalleryPlusUpgradeDialogProps) => {
  const { t } = useLocale();

  const {
    checkoutActive,
    checkoutInProgress,
    handleBackdropPointerDown,
    handleClose,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    handleUpgradeClick,
  } = usePlusUpgradeDialog({ onOpenChange, open, source: "gallery" });

  return (
    <Dialog modal={false} onOpenChange={handleDialogOpenChange} open={open}>
      <DialogContent
        className={cn(APP_DIALOG_SHELL_CLASS, checkoutActive && checkoutPassiveClass)}
        onBackdropPointerDown={handleBackdropPointerDown}
        onEscapeKeyDown={handleEscapeKeyDown}
        onInteractOutside={handleInteractOutside}
        persistentBackdrop
        showCloseButton={false}
        showOverlay={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{t("imageGalleryPlusTitle")}</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            {t("imageGalleryPlusDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={checkoutInProgress}
            onClick={handleClose}
            type="button"
          >
            {t("imageGalleryCancel")}
          </button>
          <button
            aria-busy={checkoutInProgress || undefined}
            className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1`}
            disabled={checkoutInProgress}
            onClick={handleUpgradeClick}
            type="button"
          >
            <PrimaryButtonContent loading={checkoutInProgress}>{t("imageGalleryPlusCta")}</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
