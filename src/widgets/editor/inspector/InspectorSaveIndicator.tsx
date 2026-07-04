"use client";

import { Loader2Icon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

type InspectorSaveIndicatorProps = {
  saveFooterPending: boolean;
};

export const InspectorSaveIndicator = ({ saveFooterPending }: InspectorSaveIndicatorProps) => {
  return (
    <span
      aria-live="polite"
      className={cn(
        "flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground transition-opacity duration-300",
        saveFooterPending ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <Loader2Icon aria-hidden className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" />
      <span className="sr-only sm:not-sr-only sm:truncate">Saving…</span>
    </span>
  );
};
