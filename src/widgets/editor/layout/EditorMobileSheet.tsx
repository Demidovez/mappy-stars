"use client";

import { type ReactNode } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/shared/ui";

type EditorMobileSheetProps = {
  children: ReactNode;
  open: boolean;
  title: string;
  className?: string;
  contentClassName?: string;
  description?: string;
  onOpenChange: (open: boolean) => void;
};

export const EditorMobileSheet = ({
  children,
  className,
  contentClassName,
  description,
  open,
  title,
  onOpenChange,
}: EditorMobileSheetProps) => {
  const { t } = useLocale();

  if (!open) {
    return null;
  }

  return (
    <Drawer modal={false} onOpenChange={onOpenChange} open={open} repositionInputs={false}>
      <DrawerContent
        className={cn(
          "editor-mobile-sheet z-40! pb-[max(calc(3.75rem+0.75rem),calc(3.75rem+env(safe-area-inset-bottom)))]",
          className,
        )}
        showOverlay={false}
      >
        <DrawerHeader className="pb-2 pt-1 text-left">
          <DrawerTitle className="text-base font-semibold">{title}</DrawerTitle>
          {description ? (
            <DrawerDescription className="sr-only">{description}</DrawerDescription>
          ) : (
            <DrawerDescription className="sr-only">{t("mobileEditorSheetAria")}</DrawerDescription>
          )}
        </DrawerHeader>
        <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden px-1", contentClassName)}>{children}</div>
      </DrawerContent>
    </Drawer>
  );
};
