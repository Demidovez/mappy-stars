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
            "group toast flex w-[var(--width)] max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg border border-border bg-popover px-4 py-3 text-popover-foreground shadow-lg",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "text-sm font-semibold leading-snug",
          description: "text-sm leading-snug text-muted-foreground",
          actionButton:
            "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground",
          cancelButton:
            "inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-transparent px-3 text-xs font-medium text-muted-foreground hover:bg-[#00373e]/7",
          success:
            "!border-emerald-600 !bg-emerald-600 !text-white dark:!border-emerald-500/30 dark:!bg-popover dark:!text-popover-foreground [&_[data-icon]]:!text-white dark:[&_[data-icon]]:!text-emerald-500 [&_[data-title]]:!text-white dark:[&_[data-title]]:!text-emerald-600 [&_[data-description]]:!text-white/90 dark:[&_[data-description]]:!text-muted-foreground",
          error:
            "!border-red-700 !bg-red-700 !text-white dark:!border-red-500/30 dark:!bg-popover dark:!text-popover-foreground [&_[data-button]]:!rounded-full [&_[data-button]]:!border-0 [&_[data-button]]:!bg-white [&_[data-button]]:!px-4 [&_[data-button]]:!text-[#00373e] [&_[data-button]]:hover:!bg-white/90 [&_[data-icon]]:!text-white dark:[&_[data-icon]]:!text-red-500 [&_[data-title]]:!text-white dark:[&_[data-title]]:!text-red-700 [&_[data-description]]:!text-white/90 dark:[&_[data-description]]:!text-muted-foreground",
          warning:
            "!border-amber-600 !bg-amber-600 !text-white dark:!border-amber-500/30 dark:!bg-popover dark:!text-popover-foreground [&_[data-icon]]:!text-white dark:[&_[data-icon]]:!text-amber-500 [&_[data-title]]:!text-white dark:[&_[data-title]]:!text-amber-600 [&_[data-description]]:!text-white/90 dark:[&_[data-description]]:!text-muted-foreground",
          info: "!border-sky-600 !bg-sky-600 !text-white dark:!border-sky-500/30 dark:!bg-popover dark:!text-popover-foreground [&_[data-icon]]:!text-white dark:[&_[data-icon]]:!text-sky-500 [&_[data-title]]:!text-white dark:[&_[data-title]]:!text-sky-600 [&_[data-description]]:!text-white/90 dark:[&_[data-description]]:!text-muted-foreground",
          loading:
            "!border-primary/30 !bg-popover !text-popover-foreground [&_[data-loader]]:!text-primary [&_[data-title]]:!text-popover-foreground [&_[data-description]]:!text-muted-foreground",
        },
      }}
      {...props}
    />
  );
}
