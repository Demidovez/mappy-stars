import Link from "next/link";
import { useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";

import { FOOTER_CONSTELLATION_8_MASK, SCROLL_REVEAL_OBSERVER_INIT } from "../constants";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

type SiteFooterProps = {
  createPending: boolean;
  onCreateProject: () => void;
};

export const SiteFooter = ({ createPending, onCreateProject }: SiteFooterProps) => {
  const { t } = useLocale();
  const footerDecorRef = useRef<HTMLDivElement>(null);
  const [footerDecorVisible, setFooterDecorVisible] = useState(false);

  useRevealOnceOnIntersect(footerDecorRef, setFooterDecorVisible, SCROLL_REVEAL_OBSERVER_INIT);

  return (
    <footer className="grid grid-cols-1 gap-8 overflow-x-clip lg:grid-cols-2 lg:items-stretch lg:gap-6">
      <div className="flex h-full w-full min-w-0 flex-col rounded-[50px] bg-white p-8 sm:p-10 lg:max-w-[620px] lg:p-12">
        <div className="flex min-h-0 flex-1 flex-col">
          <p className="font-heading-latin text-[32px] font-bold capitalize tracking-[0.5px] text-[#00373e] sm:text-[36px] lg:text-[40px]">
            Mappy Stars
          </p>
          <div className="mt-10 flex flex-col gap-y-8 sm:flex-row sm:items-start sm:gap-x-20 sm:gap-y-0 lg:gap-x-24">
            <div className="flex shrink-0 flex-col gap-3 text-lg tracking-[0.5px] text-[#00373e]">
              <a
                className="whitespace-nowrap hover:underline"
                data-umami-event="nav_click"
                data-umami-event-placement="footer"
                data-umami-event-target="about"
                href="#about"
              >
                {t("homeFooterAbout")}
              </a>
              <a
                className="whitespace-nowrap hover:underline"
                data-umami-event="nav_click"
                data-umami-event-placement="footer"
                data-umami-event-target="services"
                href="#services"
              >
                {t("homeFooterServices")}
              </a>
              <a
                className="whitespace-nowrap hover:underline"
                data-umami-event="nav_click"
                data-umami-event-placement="footer"
                data-umami-event-target="examples"
                href="#examples"
              >
                {t("homeNavExamples")}
              </a>
              <a
                className="whitespace-nowrap hover:underline"
                data-umami-event="nav_click"
                data-umami-event-placement="footer"
                data-umami-event-target="faq"
                href="#faq"
              >
                {t("homeFooterQuestions")}
              </a>
              <a
                className="whitespace-nowrap hover:underline"
                data-umami-event="nav_click"
                data-umami-event-placement="footer"
                data-umami-event-target="contact"
                href="#contact"
              >
                {t("homeFooterContact")}
              </a>
            </div>
            <div className="flex shrink-0 flex-col gap-3 text-lg tracking-[0.5px] text-[#00373e]">
              <Link
                className="whitespace-nowrap hover:underline"
                data-umami-event="legal_link_click"
                data-umami-event-page="terms"
                href="/terms"
              >
                {t("homeFooterTerms")}
              </Link>
              <Link
                className="whitespace-nowrap hover:underline"
                data-umami-event="legal_link_click"
                data-umami-event-page="privacy"
                href="/privacy"
              >
                {t("homeFooterPrivacy")}
              </Link>
            </div>
          </div>

          <div className="mt-auto pt-10">
            <HeaderLocaleMenu variant="footer" />
          </div>
        </div>
      </div>

      <div
        className="relative flex w-full min-w-0 overflow-hidden rounded-[50px] bg-[#00373e] p-8 sm:p-10 lg:min-h-[460px] lg:max-w-[620px] lg:p-12"
        ref={footerDecorRef}
      >
        <div className="relative z-10 flex max-w-[260px] flex-col justify-center sm:max-w-[280px]">
          <p className="font-heading text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-white lg:text-[44px]">
            {t("homeFooterCtaTitle")}
          </p>
          <button
            className="relative mt-10 inline-flex h-[54px] w-fit min-w-[160px] shrink-0 cursor-pointer items-center justify-center self-start rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#f4f4f2] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60"
            disabled={createPending}
            onClick={onCreateProject}
            type="button"
          >
            {t("homeHeroCta")}
          </button>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-2 -right-2 h-[140px] w-[120px] max-lg:hidden max-sm:translate-x-0 sm:-bottom-4 sm:-right-4 sm:h-[179px] sm:w-[157px] sm:-translate-x-[50px] lg:right-0 lg:top-8 lg:h-[171px] lg:w-[160px]"
        >
          {footerDecorVisible ? (
            <div className="hero-constellation-float-y h-full w-full">
              <div className="hero-constellation-pop-plain h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" className="h-full w-full object-contain" src="/constellation-7.svg" />
              </div>
            </div>
          ) : (
            <div className="h-full w-full" />
          )}
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-4 right-2 z-0 h-16 w-16 max-lg:origin-bottom-right max-lg:scale-[0.7] -translate-x-2 -translate-y-4 sm:bottom-7 sm:right-6 sm:h-24 sm:w-24 sm:-translate-x-5 sm:-translate-y-[30px] lg:bottom-14 lg:right-10 lg:h-[100px] lg:w-[100px]"
        >
          {footerDecorVisible ? (
            <div className="h-full w-full origin-bottom-right will-change-transform lg:scale-[1.38]">
              <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                <div
                  className={`hero-constellation-pop-plain hero-constellation-pop-plain--late h-full w-full ${FOOTER_CONSTELLATION_8_MASK}`}
                />
              </div>
            </div>
          ) : (
            <div className="h-full w-full" />
          )}
        </div>
      </div>
    </footer>
  );
};
