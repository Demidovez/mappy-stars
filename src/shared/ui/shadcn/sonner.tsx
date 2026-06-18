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
      closeButton={false}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group toast flex w-[var(--width)] max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg border border-border bg-popover px-4 py-4 text-popover-foreground shadow-lg",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "text-sm font-semibold",
          description: "text-sm text-muted-foreground",
          actionButton:
            "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground",
          cancelButton:
            "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-transparent px-3 text-xs font-medium text-muted-foreground hover:bg-muted",
          success: "border-emerald-500/30 [&_[data-icon]]:text-emerald-600 [&_[data-title]]:text-emerald-600",
          error: "[&_[data-icon]]:text-destructive",
          warning: "border-amber-500/30",
          info: "border-sky-500/30",
        },
      }}
      {...props}
    />
  );
}
