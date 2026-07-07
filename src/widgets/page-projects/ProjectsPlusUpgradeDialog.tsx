import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";

import { usePlusUpgradeDialog } from "@/shared/hooks/usePlusUpgradeDialog";
import { usePublicPricing } from "@/shared/hooks/usePublicPricing";
import { buildServicePricingCopy } from "@/shared/lib/format-marketing-pricing";
import { readLastEditorProjectId } from "@/shared/lib/last-editor-project-id";
import { useProjectsBackToEditorProjectId } from "@/shared/lib/projects-back-to-editor.hooks";
import { trackUmamiEvent } from "@/shared/lib/umami";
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

const FEATURE_LIST_CLASS =
  "ml-6 mt-2 list-none space-y-2 pl-0 text-[15px] leading-snug tracking-[0.3px] text-muted-foreground [&>li]:relative [&>li]:pl-[18px] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.42em] [&>li]:before:size-[8px] [&>li]:before:rounded-[3px] [&>li]:before:bg-primary [&>li]:before:content-['']";

const PRICE_CLASS = "text-center text-[28px] font-semibold leading-tight tracking-[0.5px] text-foreground";

const OPEN_CURRENT_PROJECT_LINK_CLASS =
  "cursor-pointer text-sm text-muted-foreground underline underline-offset-3 transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60";

type ProjectsPlusUpgradeDialogProps = {
  open: boolean;
  soleProjectId?: null | string;
  source?: string;
  variant?: "credits" | "projects" | "upgrade";
  onOpenChange: (open: boolean) => void;
};

export const ProjectsPlusUpgradeDialog = ({
  open,
  onOpenChange,
  soleProjectId = null,
  source = "projects_list",
  variant = "projects",
}: ProjectsPlusUpgradeDialogProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const pricing = usePublicPricing();
  const backToEditorProjectId = useProjectsBackToEditorProjectId();

  const {
    checkoutActive,
    checkoutInProgress,
    handleBackdropPointerDown,
    handleClose,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    handleUpgradeClick,
  } = usePlusUpgradeDialog({ onOpenChange, open, source });

  const { plusFeat1, plusFeat2, plusFeat4, plusPrice } = useMemo(() => buildServicePricingCopy(pricing), [pricing]);
  const isEditorPage = /^\/projects\/[^/]+$/.test(pathname);
  const resolvedCurrentProjectId = backToEditorProjectId ?? readLastEditorProjectId() ?? soleProjectId;
  const showOpenCurrentProjectLink = variant === "projects" && !isEditorPage && resolvedCurrentProjectId !== null;

  const description =
    variant === "credits"
      ? "Need more credits for downloads or to lift other limits? Upgrade to Plus — it includes credits with your plan and lets you top up anytime."
      : variant === "upgrade"
        ? "Get unlimited projects, included credits, and full access to all premium features."
        : "Free plan includes 1 project. Get Plus for unlimited projects and all premium features.";

  const handleOpenCurrentProject = useCallback(() => {
    if (!resolvedCurrentProjectId) {
      return;
    }

    trackUmamiEvent("nav_editor", { source: "projects_plus_upgrade" });
    handleClose();
    router.push(`/projects/${resolvedCurrentProjectId}`);
  }, [handleClose, resolvedCurrentProjectId, router]);

  return (
    <Dialog modal={false} onOpenChange={handleDialogOpenChange} open={open}>
      <DialogContent
        className={cn(APP_DIALOG_SHELL_CLASS, checkoutActive && checkoutPassiveClass)}
        data-app-dialog
        onBackdropPointerDown={handleBackdropPointerDown}
        onEscapeKeyDown={handleEscapeKeyDown}
        onInteractOutside={handleInteractOutside}
        persistentBackdrop
        showCloseButton={false}
        showOverlay={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>Upgrade to Plus</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>{description}</DialogDescription>
        </DialogHeader>

        <ul className={FEATURE_LIST_CLASS}>
          <li>Unlimited projects</li>
          <li>{plusFeat1}</li>
          <li>{plusFeat2}</li>
          <li>All features unlocked</li>
          <li>{plusFeat4}</li>
        </ul>

        <p className={PRICE_CLASS}>{plusPrice}</p>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={checkoutInProgress}
            onClick={handleClose}
            type="button"
          >
            Cancel
          </button>
          <button
            aria-busy={checkoutInProgress || undefined}
            className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1`}
            disabled={checkoutInProgress}
            onClick={handleUpgradeClick}
            type="button"
          >
            <PrimaryButtonContent loading={checkoutInProgress}>Get Plus Plan</PrimaryButtonContent>
          </button>

          {showOpenCurrentProjectLink ? (
            <div className="-mb-4 w-full basis-full text-center">
              <button
                className={OPEN_CURRENT_PROJECT_LINK_CLASS}
                disabled={checkoutInProgress}
                onClick={handleOpenCurrentProject}
                type="button"
              >
                Open current project
              </button>
            </div>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
