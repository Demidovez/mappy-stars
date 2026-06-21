import Link from "next/link";

import { useLocale } from "@/shared/lib/i18n";
import { HeaderLocaleMenu } from "@/widgets/header/HeaderLocaleMenu";

import { FooterCtaStarfield } from "../ui/FooterCtaStarfield";
import { FooterNavStarfield } from "../ui/FooterNavStarfield";

type SiteFooterProps = {
  createPending: boolean;
  onCreateProject: () => void;
};

export const SiteFooter = ({ createPending, onCreateProject }: SiteFooterProps) => {
  const { t } = useLocale();

  return (
    <footer className="grid grid-cols-1 gap-8 overflow-x-clip lg:grid-cols-2 lg:items-stretch lg:gap-6">
      <div className="relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[50px] bg-white p-8 sm:p-10 lg:max-w-[620px] lg:p-12">
        <FooterNavStarfield />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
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

      <div className="relative flex w-full min-w-0 overflow-hidden rounded-[50px] bg-[#00373e] p-8 sm:p-10 lg:min-h-[460px] lg:max-w-[620px] lg:p-12">
        <FooterCtaStarfield />
        <div className="relative z-10 flex max-w-md flex-col justify-center">
          <p className="font-heading text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-white lg:text-[44px]">
            {t("homeFooterCtaTitle")}
          </p>
          <p className="mt-5 max-w-136 text-pretty text-lg leading-[1.55] tracking-[0.5px] text-white/80">
            {t("homeFooterCtaBody")}
          </p>
          <button
            className="relative mt-8 inline-flex h-[54px] w-fit min-w-[160px] shrink-0 cursor-pointer items-center justify-center self-start rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#f4f4f2] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60"
            disabled={createPending}
            onClick={onCreateProject}
            type="button"
          >
            {t("homeHeroCta")}
          </button>
        </div>
      </div>
    </footer>
  );
};
