/* eslint-disable @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */
import { useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";

import { ASSETS, HERO_CONSTELLATION_1_MASK, SCROLL_REVEAL_OBSERVER_INIT, SERVICES_STARS_2_MASK } from "../constants";
import { PrimaryButton } from "../ui/PrimaryButton";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

/** Aligns bullet lists across the four `#services` pricing cards (mixed one-line / badge titles). */
const SERVICE_CARD_HEADING_BAND_CLASS = "flex min-h-12 shrink-0 items-start sm:min-h-14 lg:min-h-12 xl:min-h-16";

const SERVICE_CARD_FEATURE_LIST_CLASS =
  "mt-1.5 -ml-[5px] w-full list-none space-y-[calc(0.375rem*1.15*1.15)] pl-0 text-[15px] leading-[20px] tracking-[0.5px] text-[#00373e] sm:space-y-[calc(0.5rem*1.15*1.15)] sm:text-[17px] sm:leading-[22px] [&>li]:relative [&>li]:pl-[18px] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.42em] [&>li]:before:size-[8px] [&>li]:before:rounded-[3px] [&>li]:before:bg-[#055c65] [&>li]:before:content-['']";

const SERVICE_CARD_FREE_PRICE_NOTE_CLASS =
  "max-w-[280px] text-center text-[13px] leading-snug tracking-[0.4px] text-gray-500 sm:text-[14px]";

/** Same layout band as `SERVICE_CARD_FREE_PRICE_NOTE_CLASS` text (two lines) when the note is omitted. */
const SERVICE_CARD_FREE_PRICE_NOTE_SPACER_CLASS = `${SERVICE_CARD_FREE_PRICE_NOTE_CLASS} min-h-[2lh] shrink-0`;

type ServicesSectionProps = {
  onChooseDayPass: () => void;
  onChoosePlus: () => void;
};

export const ServicesSection = ({ onChooseDayPass, onChoosePlus }: ServicesSectionProps) => {
  const { t } = useLocale();
  const servicesHeaderRef = useRef<HTMLDivElement>(null);
  const [servicesHeaderInView, setServicesHeaderInView] = useState(false);

  useRevealOnceOnIntersect(servicesHeaderRef, setServicesHeaderInView, SCROLL_REVEAL_OBSERVER_INIT);

  return (
    <section className="relative scroll-mt-28 overflow-x-clip" id="services">
      <div
        aria-hidden
        className="pointer-events-none absolute left-2 top-4 z-0 h-[calc(3.5rem*0.7)] w-[calc(3.5rem*0.7)] max-[1024px]:-translate-y-[55px] sm:left-4 sm:top-6 sm:h-[calc(4rem*0.7)] sm:w-[calc(4rem*0.7)] lg:left-4 lg:top-8 lg:h-[67px] lg:w-[67px] xl:left-6 xl:top-10 xl:h-[calc(88px*0.7*1.2)] xl:w-[calc(88px*0.7*1.2)]"
      >
        <RevealSwap fallback={<div className="h-full w-full" />} visible={servicesHeaderInView}>
          <div className="hero-constellation-float-y h-full w-full">
            <div className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_1_MASK}`} />
          </div>
        </RevealSwap>
      </div>
      <div className="relative z-10 space-y-10">
        <div
          aria-hidden
          className="pointer-events-none absolute right-2 top-2 z-0 h-12 w-12 max-[1024px]:-translate-y-[55px] sm:right-4 sm:top-4 sm:h-14 sm:w-14 lg:right-4 lg:top-6 lg:h-[77px] lg:w-[77px] xl:right-6 xl:top-8 xl:h-[86px] xl:w-[86px]"
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={servicesHeaderInView}>
            <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
              <div
                className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${SERVICES_STARS_2_MASK}`}
              />
            </div>
          </RevealSwap>
        </div>
        <div className="mx-auto max-w-3xl text-center" ref={servicesHeaderRef}>
          <p className="text-[12px] font-medium uppercase tracking-[0.5px] text-[#00373e]">
            {t("homeServicesEyebrow")}
          </p>
          <h2 className="mt-4 text-balance text-[28px] font-bold leading-tight tracking-[0.5px] text-[#00373e] lg:text-[40px]">
            {t("homeServicesTitle")}
          </h2>
          <p className="mt-4 text-[15px] leading-[29px] tracking-[0.5px] text-[#00373e] lg:text-[19px] lg:leading-[29px]">
            {t("homeServicesIntro")}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-1">
          <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-white py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[30px] xl:py-10 xl:px-[30px]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                <h3 className="max-w-[14ch] text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:max-w-[360px] sm:text-[23px] lg:max-w-[12ch] lg:text-[22px] xl:max-w-[360px] xl:text-[31px]">
                  {t("homeSvcMindTitle")}
                </h3>
              </div>
              <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                <li>{t("homeSvcFreeList1")}</li>
                <li>{t("homeSvcFreeList2")}</li>
                <li>{t("homeSvcFreeList3")}</li>
              </ul>
            </div>
            <div className="mt-auto flex flex-col items-center gap-2 pt-6 text-center sm:pt-8">
              <p className="text-[34px] font-semibold leading-tight tracking-[0.5px] text-[#00373e]">
                {t("homeSvcPriceFree")}
              </p>
              <div aria-hidden className={SERVICE_CARD_FREE_PRICE_NOTE_SPACER_CLASS} />
              <PrimaryButton className="-mt-[10px] !text-[17px]">{t("homeBtnChoose")}</PrimaryButton>
            </div>
          </article>

          <article className="relative z-20 flex min-h-[380px] flex-col overflow-visible rounded-[50px] bg-[#f9e6d0] sm:min-h-[420px] lg:min-h-[455px] lg:origin-center lg:scale-105 lg:rounded-[60px] xl:scale-110">
            <div className="flex min-h-0 flex-1 flex-col justify-between px-[32px] pt-8 pb-1 lg:px-[30px] lg:pt-8 lg:pb-1 xl:px-[30px] xl:pt-10 xl:pb-3">
              <div className="flex min-h-0 flex-1 flex-col">
                <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                  <h3 className="inline-flex max-w-full flex-row flex-nowrap items-center gap-2 text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:max-w-[300px] sm:gap-2.5 sm:text-[23px] lg:text-[22px] xl:max-w-[300px] xl:gap-3 xl:text-[31px]">
                    <span className="shrink-0 leading-tight">{t("homeSvcTherapyTitle")}</span>
                    <span className="inline-flex w-fit shrink-0 items-center rounded-full bg-[#00373e]/12 px-2.5 py-1 text-[0.498em] font-semibold leading-none tracking-[0.35px] text-[#00373e] sm:px-3 sm:py-1.5">
                      {t("homeSvcTherapyBadge")}
                    </span>
                  </h3>
                </div>
                <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                  <li>{t("homeSvcGroupsList1")}</li>
                  <li>{t("homeSvcGroupsList2")}</li>
                  <li>{t("homeSvcGroupsList3")}</li>
                </ul>
              </div>
              <div className="flex flex-col items-center gap-2 pt-6 text-center sm:pt-0">
                <p className={`${SERVICE_CARD_FREE_PRICE_NOTE_CLASS} mt-[20px]`}>{t("homeSvcPriceFreeNote")}</p>
                <p className="text-[34px] font-semibold leading-tight tracking-[0.5px] text-[#00373e]">
                  {t("homeSvcPriceFree")}
                </p>
                <div className="flex flex-col items-center gap-2 pt-1">
                  <span className="relative mb-[10px] mt-[30px] inline-flex overflow-visible">
                    <PrimaryButton className="relative z-0 !text-[17px]">{t("homeBtnChoose")}</PrimaryButton>
                    <img
                      alt=""
                      className="home-service-pencil-line-in pointer-events-none absolute left-1/2 top-1/2 z-10 h-auto w-[min(242px,calc(100vw-2.5rem))] max-w-[calc(100vw-2.5rem)] select-none"
                      decoding="async"
                      height={121}
                      src={ASSETS.aroundLine}
                      width={242}
                    />
                  </span>
                  <div className="text-center text-[16px] font-semibold tracking-[0.5px] sm:text-[18px] lg:text-[17px] xl:text-[20px]">
                    <span className="inline-flex shrink-0 items-center rounded-full bg-[#fe5a14]/12 px-2 py-[6px] text-[0.65em] font-semibold leading-none tracking-[0.35px] text-[#fe5a14] sm:px-2.5 xl:px-3">
                      {t("homeSvcBestValueBadge")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-white py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[30px] xl:py-10 xl:px-[30px]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                <h3 className="text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:text-[23px] lg:text-[22px] xl:text-[31px]">
                  {t("homeSvcGroupsTitle")}
                </h3>
              </div>
              <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                <li>{t("homeSvcGroupsList1")}</li>
                <li>{t("homeSvcGroupsList2")}</li>
                <li>{t("homeSvcGroupsList3")}</li>
              </ul>
            </div>
            <div className="flex flex-col items-center gap-2 pt-6 text-center sm:pt-0">
              <p className="flex flex-col items-center gap-1 leading-none">
                <span className="text-[34px] font-semibold tracking-[0.5px] text-[#00373e]">
                  {t("homeSvcPriceDayPassAmount")}
                </span>
                <span className="mb-[24px] text-[17px] font-medium leading-snug tracking-[0.5px] text-[#00373e]">
                  {t("homeSvcPriceDayPassPeriod")}
                </span>
              </p>
              <PrimaryButton className="-mt-[10px] !text-[17px]" onClick={onChooseDayPass}>
                {t("homeBtnChoose")}
              </PrimaryButton>
            </div>
          </article>

          <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-[#f9e6d0] py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[30px] xl:py-10 xl:px-[30px]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                <h3 className="inline-flex max-w-full flex-row flex-nowrap items-center gap-2 text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:gap-2.5 sm:text-[23px] lg:text-[22px] xl:gap-3 xl:text-[31px]">
                  <span className="shrink-0">{t("homeSvcProgramsPlus")}</span>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[#00373e]/12 px-2.5 py-1 text-[0.65em] font-semibold leading-none tracking-[0.35px] text-[#00373e] sm:px-3 sm:py-1.5">
                    {t("homeSvcProgramsBadge")}
                  </span>
                </h3>
              </div>
              <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                <li>{t("homeSvcGroupsList1")}</li>
                <li>{t("homeSvcGroupsList2")}</li>
                <li>{t("homeSvcGroupsList3")}</li>
              </ul>
            </div>
            <div className="flex flex-col items-center gap-2 pt-6 text-center sm:pt-0">
              <p className="flex flex-col items-center gap-1 leading-none">
                <span className="text-[34px] font-semibold tracking-[0.5px] text-[#00373e]">
                  {t("homeSvcPricePlusAmount")}
                </span>
                <span className="mb-[24px] text-[17px] font-medium leading-snug tracking-[0.5px] text-[#00373e]">
                  {t("homeSvcPricePlusPeriod")}
                </span>
              </p>
              <PrimaryButton className="-mt-[10px] !text-[17px]" onClick={onChoosePlus}>
                {t("homeBtnChoose")}
              </PrimaryButton>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
