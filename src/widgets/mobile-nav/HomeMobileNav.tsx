"use client";

import { Menu } from "lucide-react";
import * as React from "react";

import { useLocale } from "@/shared/lib/i18n";
import { scrollToPageHash } from "@/shared/lib/scroll-to-page-hash";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/shadcn/button";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/shadcn/dialog";
import { HeaderAuthControl } from "@/widgets/header/HeaderAuthControl";
import { MARKETING_LIGHT_CLASS } from "@/widgets/header/marketing-light-class";

const MOBILE_NAV_LINK_CLASS =
  "block cursor-pointer border-b-2 border-transparent py-3.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]";

type MobileNavLinkProps = {
  children: React.ReactNode;
  href: string;
  umamiTarget: string;
  onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
};

const MobileNavLink = ({ children, href, onNavigate, umamiTarget }: MobileNavLinkProps) => {
  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      onNavigate(event, href);
    },
    [href, onNavigate],
  );

  return (
    <a
      className={MOBILE_NAV_LINK_CLASS}
      data-umami-event="nav_click"
      data-umami-event-placement="mobile"
      data-umami-event-target={umamiTarget}
      href={href}
      onClick={handleClick}
    >
      {children}
    </a>
  );
};

export const HomeMobileNav = () => {
  const { t } = useLocale();
  const [open, setOpen] = React.useState(false);

  const close = React.useCallback(() => {
    trackUmamiEvent("mobile_nav_toggle", { action: "close" });
    setOpen(false);
  }, []);

  const openMenu = React.useCallback(() => {
    trackUmamiEvent("mobile_nav_toggle", { action: "open" });
    setOpen(true);
  }, []);

  const handleSectionNavClick = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (scrollToPageHash(href)) {
        event.preventDefault();
      }

      close();
    },
    [close],
  );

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
          aria-describedby={undefined}
          className={cn(
            MARKETING_LIGHT_CLASS,
            "fixed inset-y-0 right-0 left-auto top-0 h-dvh max-h-dvh w-[min(100%,320px)] max-w-none translate-x-0 translate-y-0 gap-0 rounded-none rounded-l-[28px] border-0 border-l border-[#00373e]/12 bg-[#f7f6f4] p-0 ring-0 sm:max-w-none dark:bg-[#f7f6f4]",
            "data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right-4 data-open:zoom-in-100",
            "data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-4 data-closed:zoom-out-100",
          )}
          id="home-mobile-nav-panel"
          showCloseButton
        >
          <DialogTitle className="sr-only">{t("homeAriaMainNavTitle")}</DialogTitle>
          <div className="flex h-full max-h-dvh flex-col pt-[max(3.5rem,env(safe-area-inset-top))] pr-2 pb-[max(1rem,env(safe-area-inset-bottom))] pl-6">
            <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <MobileNavLink href="#about" onNavigate={handleSectionNavClick} umamiTarget="about">
                {t("homeNavAbout")}
              </MobileNavLink>
              <MobileNavLink href="#services" onNavigate={handleSectionNavClick} umamiTarget="services">
                {t("homeNavServices")}
              </MobileNavLink>
              <MobileNavLink href="#examples" onNavigate={handleSectionNavClick} umamiTarget="examples">
                {t("homeNavExamples")}
              </MobileNavLink>
              <MobileNavLink href="#faq" onNavigate={handleSectionNavClick} umamiTarget="faq">
                {t("homeFooterQuestions")}
              </MobileNavLink>
              <MobileNavLink href="#contact" onNavigate={handleSectionNavClick} umamiTarget="contact">
                {t("homeFooterContact")}
              </MobileNavLink>
            </nav>
            <div className="mt-6 flex shrink-0 flex-wrap items-center gap-4 border-t border-[#00373e]/10 pt-6">
              <HeaderAuthControl variant="icon" />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
