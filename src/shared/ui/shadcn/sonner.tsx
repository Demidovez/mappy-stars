"use client";

import { useTheme } from "next-themes";
import * as React from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster({ ...props }: ToasterProps) {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group toast flex w-[var(--width)] max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-lg",
          content: "flex flex-1 flex-col gap-0.5",
          title: "text-sm font-semibold",
          description: "text-sm text-muted-foreground",
          actionButton:
            "inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground",
          cancelButton:
            "inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-border bg-transparent px-3 text-xs font-medium text-muted-foreground hover:bg-muted",
          closeButton:
            "absolute right-2 top-2 left-auto z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground hover:bg-muted hover:text-foreground",
          success: "border-emerald-500/20",
          error: "[&_[data-icon]]:text-destructive",
          warning: "border-amber-500/30",
          info: "border-sky-500/30",
        },
      }}
      {...props}
    />
  );
}
