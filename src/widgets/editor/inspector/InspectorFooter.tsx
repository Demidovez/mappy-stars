"use client";

import { Loader2Icon, MessageCircle } from "lucide-react";
import { useCallback, useState } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";
import { ContactSupportDialog } from "@/widgets/contact-support";

const INSPECTOR_FOOTER_PLAN_BUTTON_CLASS = "h-8 shrink-0 rounded-full px-3 text-sm font-semibold active:translate-y-0";

const INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS =
  "transition-opacity duration-1000 ease-in-out motion-reduce:transition-none";

type InspectorFooterProps = {
  saveFooterPending: boolean;
};

export const InspectorFooter = ({ saveFooterPending }: InspectorFooterProps) => {
  const [supportOpen, setSupportOpen] = useState(false);

  const handleSupportOpen = useCallback(() => {
    setSupportOpen(true);
  }, []);

  const handleOurProductsClick = useCallback(() => {
    trackUmamiEvent("nav_marketing_site", { source: "inspector_footer" });
  }, []);

  return (
    <>
      <div className="flex h-8 w-full items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="grid shrink-0 [grid-template-areas:'stack']">
          <span
            className={cn(
              "[grid-area:stack] flex h-8 items-center gap-2",
              INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS,
              saveFooterPending ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <span className="min-w-0 truncate">Saving…</span>
            <Loader2Icon
              aria-hidden
              className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
            />
          </span>
          <span
            className={cn(
              "[grid-area:stack] flex h-8 items-center",
              INSPECTOR_FOOTER_LEFT_TRANSITION_CLASS,
              saveFooterPending ? "pointer-events-none opacity-0" : "opacity-100",
            )}
          >
            <Button
              className="shrink-0 rounded-full px-3"
              onClick={handleSupportOpen}
              size="sm"
              type="button"
              variant="secondary"
            >
              <MessageCircle aria-hidden />
              Help
            </Button>
          </span>
        </div>

        <Button
          asChild
          className={cn(
            INSPECTOR_FOOTER_PLAN_BUTTON_CLASS,
            "border-[#00373e] bg-transparent text-xs text-[#00373e] opacity-50 hover:bg-[#00373e]/7 hover:text-[#00373e] hover:opacity-100 dark:border-foreground/35 dark:text-foreground dark:opacity-90 dark:hover:bg-foreground/10 dark:hover:text-foreground dark:hover:opacity-100",
          )}
          size="sm"
          type="button"
          variant="outline"
        >
          <a
            data-umami-event="nav_marketing_site"
            href="https://shoomit.com"
            onClick={handleOurProductsClick}
            rel="noopener noreferrer"
            target="_blank"
          >
            Our Products
          </a>
        </Button>
      </div>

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
