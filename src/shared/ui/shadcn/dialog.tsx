"use client";

import { DismissableLayerBranch } from "@radix-ui/react-dismissable-layer";
import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/shared/lib/utils";
import { shouldPreventDialogOutsideDismiss } from "@/shared/ui/dialog-outside-interaction";
import { Button } from "@/shared/ui/shadcn/button";

const DIALOG_CLOSE_BUTTON_WRAPPER_CLASS = "absolute top-4 right-6 md:hidden";

const DIALOG_CLOSE_BUTTON_CLASS =
  "rounded-lg bg-transparent text-[#00373e] transition-colors duration-150 ease-out hover:bg-[#00373e]/7 active:translate-y-0 active:bg-[#00373e]/10 focus-visible:border-transparent focus-visible:ring-0 dark:text-foreground dark:hover:bg-foreground/10 dark:active:bg-foreground/15";

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  closeButtonClassName,
  onBackdropPointerDown,
  onEscapeKeyDown,
  onFocusOutside,
  onInteractOutside,
  onPointerDownOutside,
  overlayClassName,
  persistentBackdrop = false,
  /** Renders the top-right dismiss control on viewports below `md` only. */
  showCloseButton = true,
  showOverlay = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  closeButtonClassName?: string;
  onBackdropPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  overlayClassName?: string;
  persistentBackdrop?: boolean;
  showCloseButton?: boolean;
  showOverlay?: boolean;
}) {
  const contentRef = React.useRef<HTMLDivElement>(null);

  const backdropClassName = cn(
    "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs",
    overlayClassName,
  );

  const preventOutsideDismissWhenNeeded = React.useCallback((event: Event) => {
    if (shouldPreventDialogOutsideDismiss(event, contentRef.current)) {
      event.preventDefault();
    }
  }, []);

  return (
    <DialogPortal>
      {showOverlay ? <DialogOverlay className={overlayClassName} /> : null}
      {!showOverlay && persistentBackdrop ? (
        <div aria-hidden className={backdropClassName} onPointerDown={onBackdropPointerDown} />
      ) : null}
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl bg-popover p-6 text-sm text-popover-foreground shadow-none duration-100 outline-none sm:max-w-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className,
        )}
        onEscapeKeyDown={(event) => {
          preventOutsideDismissWhenNeeded(event);
          onEscapeKeyDown?.(event);
        }}
        onFocusOutside={(event) => {
          preventOutsideDismissWhenNeeded(event);
          onFocusOutside?.(event);
        }}
        onInteractOutside={(event) => {
          preventOutsideDismissWhenNeeded(event);
          onInteractOutside?.(event);
        }}
        onPointerDownOutside={(event) => {
          preventOutsideDismissWhenNeeded(event);
          onPointerDownOutside?.(event);
        }}
        {...props}
        ref={contentRef}
      >
        <DismissableLayerBranch className="contents">{children}</DismissableLayerBranch>
        {showCloseButton && (
          <div className={cn(DIALOG_CLOSE_BUTTON_WRAPPER_CLASS, closeButtonClassName)} data-slot="dialog-close-wrapper">
            <DialogPrimitive.Close data-slot="dialog-close" asChild>
              <Button variant="ghost" className={DIALOG_CLOSE_BUTTON_CLASS} size="icon-sm">
                <XIcon />
                <span className="sr-only">Close</span>
              </Button>
            </DialogPrimitive.Close>
          </div>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-2", className)} {...props} />;
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-heading leading-none font-medium", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
