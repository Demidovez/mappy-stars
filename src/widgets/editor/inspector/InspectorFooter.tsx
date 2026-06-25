"use client";

import { Loader2Icon } from "lucide-react";

import { type ApiUser } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui";

type InspectorFooterProps = {
  saveFooterPending: boolean;
  user: ApiUser | null;
};

export const InspectorFooter = ({ saveFooterPending, user }: InspectorFooterProps) => {
  const { t } = useLocale();

  return (
    <footer className={cn("shrink-0 border-t border-border px-4 pt-2.5 pb-2 text-xs text-muted-foreground")}>
      <div className="relative h-6 w-full">
        <span
          className={cn(
            "absolute inset-0 flex items-center gap-2 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
            saveFooterPending ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <span className="min-w-0 truncate">{t("statusSaving")}</span>
          <Loader2Icon
            aria-hidden
            className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        </span>
        <span
          className={cn(
            "absolute inset-0 flex items-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
            saveFooterPending ? "pointer-events-none opacity-0" : "opacity-100",
          )}
        >
          {user ? (
            <Badge
              className="h-auto max-w-full truncate border-border/60 bg-transparent px-1.5 py-1 text-[10px] font-normal leading-none text-muted-foreground"
              variant="outline"
            >
              {t("plan")}: {user.subscriptionTier}
            </Badge>
          ) : null}
        </span>
      </div>
    </footer>
  );
};
