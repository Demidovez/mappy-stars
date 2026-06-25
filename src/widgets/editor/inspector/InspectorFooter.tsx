"use client";

import { Loader2Icon, MessageCircle } from "lucide-react";
import { useCallback, useState } from "react";

import { type ApiUser } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Badge, Button } from "@/shared/ui";
import { ContactSupportDialog } from "@/widgets/contact-support";

type InspectorFooterProps = {
  saveFooterPending: boolean;
  user: ApiUser | null;
};

export const InspectorFooter = ({ saveFooterPending, user }: InspectorFooterProps) => {
  const { t } = useLocale();
  const [supportOpen, setSupportOpen] = useState(false);

  const handleSupportOpen = useCallback(() => {
    setSupportOpen(true);
  }, []);

  return (
    <>
      <footer className={cn("shrink-0 border-t border-border px-4 py-2 text-xs text-muted-foreground")}>
        <div className="relative h-8 w-full">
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
              "absolute inset-0 flex items-center justify-between gap-2 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending ? "pointer-events-none opacity-0" : "opacity-100",
            )}
          >
            {user ? (
              <>
                <Badge
                  className="h-auto min-w-0 max-w-[55%] truncate border-border/60 bg-transparent px-1.5 py-1 text-[10px] font-normal leading-none text-muted-foreground"
                  variant="outline"
                >
                  {t("plan")}: {user.subscriptionTier}
                </Badge>
                <Button className="shrink-0" onClick={handleSupportOpen} size="sm" type="button" variant="secondary">
                  <MessageCircle aria-hidden />
                  {t("inspectorContactSupport")}
                </Button>
              </>
            ) : null}
          </span>
        </div>
      </footer>

      <ContactSupportDialog
        onOpenChange={setSupportOpen}
        open={supportOpen}
        origin="editor"
        showDescription={false}
        source="inspector_footer"
      />
    </>
  );
};
