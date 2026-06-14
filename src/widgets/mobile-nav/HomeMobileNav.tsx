"use client";

import { Menu } from "lucide-react";
import * as React from "react";

import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/shadcn/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/shadcn/dialog";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";

const MOBILE_NAV_LINK_CLASS =
  "block cursor-pointer border-b-2 border-transparent py-3.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]";

export const HomeMobileNav = () => {
  const { t } = useLocale();
  const { isLoading: authLoading } = useAuth();
  const [open, setOpen] = React.useState(false);

  const close = React.useCallback(() => {
    trackUmamiEvent("mobile_nav_toggle", { action: "close" });
    setOpen(false);
  }, []);

  const openMenu = React.useCallback(() => {
    trackUmamiEvent("mobile_nav_toggle", { action: "open" });
    setOpen(true);
  }, []);

  return (
    <div className="lg:hidden">
      <Button
        aria-controls="home-mobile-nav-panel"
        aria-expanded={open}
        aria-label={t("homeAriaOpenMenu")}
        className="relative z-10 shrink-0 text-[#00373e] hover:bg-[#00373e]/8"
        onClick={openMenu}
        size="icon"
        type="button"
        variant="ghost"
      >
        <Menu aria-hidden className="size-7" strokeWidth={1.75} />
      </Button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent
          className={cn(
            "fixed inset-y-0 right-0 left-auto top-0 h-dvh max-h-dvh w-[min(100%,320px)] max-w-none translate-x-0 translate-y-0 gap-0 rounded-none rounded-l-[28px] border-0 border-l border-[#00373e]/12 bg-[#f7f6f4] p-0 ring-0 sm:max-w-none",
            "data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right-4 data-open:zoom-in-100",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-4 data-closed:zoom-out-100",
          )}
          id="home-mobile-nav-panel"
          showCloseButton
        >
          <DialogTitle className="sr-only">{t("homeAriaMainNavTitle")}</DialogTitle>
          <div className="flex h-full max-h-dvh flex-col pt-[max(3.5rem,env(safe-area-inset-top))] pr-2 pb-[max(1rem,env(safe-area-inset-bottom))] pl-6">
            <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <a
                className={MOBILE_NAV_LINK_CLASS}
                data-umami-event="nav_click"
                data-umami-event-placement="mobile"
                data-umami-event-target="about"
                href="#about"
                onClick={close}
              >
                {t("homeNavAbout")}
              </a>
              <a
                className={MOBILE_NAV_LINK_CLASS}
                data-umami-event="nav_click"
                data-umami-event-placement="mobile"
                data-umami-event-target="services"
                href="#services"
                onClick={close}
              >
                {t("homeNavServices")}
              </a>
              <a
                className={MOBILE_NAV_LINK_CLASS}
                data-umami-event="nav_click"
                data-umami-event-placement="mobile"
                data-umami-event-target="examples"
                href="#examples"
                onClick={close}
              >
                {t("homeNavExamples")}
              </a>
              <a
                className={MOBILE_NAV_LINK_CLASS}
                data-umami-event="nav_click"
                data-umami-event-placement="mobile"
                data-umami-event-target="faq"
                href="#faq"
                onClick={close}
              >
                {t("homeFooterQuestions")}
              </a>
              <a
                className={MOBILE_NAV_LINK_CLASS}
                data-umami-event="nav_click"
                data-umami-event-placement="mobile"
                data-umami-event-target="contact"
                href="#contact"
                onClick={close}
              >
                {t("homeFooterContact")}
              </a>
            </nav>
            {!authLoading ? (
              <div className="mt-6 flex shrink-0 flex-wrap items-center gap-4 border-t border-[#00373e]/10 pt-6">
                <HeaderLocaleMenu listPlacement="up" variant="icon" />
                <HeaderAuthControl variant="icon" />
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
