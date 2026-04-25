"use client";

import { Menu } from "lucide-react";
import * as React from "react";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/shadcn/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/shadcn/dialog";

import { HeaderAuthControl } from "./header-auth-control";
import { HeaderLocaleMenu } from "./header-locale-menu";
import { ThemeToggleButton } from "./theme-toggle-button";

const MOBILE_NAV_LINK_CLASS =
  "block cursor-pointer border-b-2 border-transparent py-3.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]";

export function HomeMobileNav() {
  const { t } = useLocale();
  const { isLoading: authLoading } = useAuth();
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);

  return (
    <div className="lg:hidden">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="relative z-10 shrink-0 text-[#00373e] hover:bg-[#00373e]/8"
        aria-expanded={open}
        aria-controls="home-mobile-nav-panel"
        aria-label={t("homeAriaOpenMenu")}
        onClick={() => setOpen(true)}
      >
        <Menu className="size-7" strokeWidth={1.75} aria-hidden />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          id="home-mobile-nav-panel"
          showCloseButton
          className={cn(
            "fixed inset-y-0 right-0 left-auto top-0 h-dvh max-h-dvh w-[min(100%,320px)] max-w-none translate-x-0 translate-y-0 gap-0 rounded-none rounded-l-[28px] border-0 border-l border-[#00373e]/12 bg-[#f7f6f4] p-0 ring-0 sm:max-w-none",
            "data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right-4 data-open:zoom-in-100",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-4 data-closed:zoom-out-100",
          )}
        >
          <DialogTitle className="sr-only">
            {t("homeAriaMainNavTitle")}
          </DialogTitle>
          <div className="flex h-full max-h-dvh flex-col pt-[max(3.5rem,env(safe-area-inset-top))] pr-2 pb-[max(1rem,env(safe-area-inset-bottom))] pl-6">
            <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <a
                href="#about"
                className={MOBILE_NAV_LINK_CLASS}
                onClick={close}
              >
                {t("homeNavAbout")}
              </a>
              <a
                href="#services"
                className={MOBILE_NAV_LINK_CLASS}
                onClick={close}
              >
                {t("homeNavServices")}
              </a>
              <a
                href="#examples"
                className={MOBILE_NAV_LINK_CLASS}
                onClick={close}
              >
                {t("homeNavExamples")}
              </a>
              <a href="#faq" className={MOBILE_NAV_LINK_CLASS} onClick={close}>
                {t("homeFooterQuestions")}
              </a>
              <a
                href="#contact"
                className={MOBILE_NAV_LINK_CLASS}
                onClick={close}
              >
                {t("homeFooterContact")}
              </a>
            </nav>
            {!authLoading ? (
              <div className="mt-6 flex shrink-0 flex-wrap items-center gap-4 border-t border-[#00373e]/10 pt-6 sm:hidden">
                <div className="flex size-11 shrink-0 items-center justify-center">
                  <ThemeToggleButton plain />
                </div>
                <HeaderLocaleMenu variant="icon" listPlacement="up" />
                <HeaderAuthControl variant="icon" />
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
