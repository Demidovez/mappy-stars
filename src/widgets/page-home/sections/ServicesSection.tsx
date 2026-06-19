import { Loader2Icon } from "lucide-react";
import { useRef, useState } from "react";

import { usePublicPricing } from "@/shared/hooks/usePublicPricing";
import {
  applyTemplate,
  estimatePosterDownloads,
  formatCreditsCount,
  formatUsdPrice,
} from "@/shared/lib/format-marketing-pricing";
import { useLocale } from "@/shared/lib/i18n";

import { ASSETS, HERO_CONSTELLATION_1_MASK, SCROLL_REVEAL_OBSERVER_INIT, SERVICES_STARS_2_MASK } from "../constants";
import { PrimaryButton } from "../ui/PrimaryButton";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

/** Aligns titles across the two `#services` pricing cards (plain vs badge titles). */
const SERVICE_CARD_HEADING_BAND_CLASS = "flex min-h-12 shrink-0 items-start sm:min-h-14 lg:min-h-12 xl:min-h-16";

const SERVICE_CARD_FEATURE_LIST_CLASS =
  "mt-1.5 -ml-[5px] w-full list-none space-y-[calc(0.375rem*1.15*1.15)] pl-0 text-[15px] leading-[20px] tracking-[0.5px] text-[#00373e] sm:space-y-[calc(0.5rem*1.15*1.15)] sm:text-[17px] sm:leading-[22px] [&>li]:relative [&>li]:pl-[18px] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.42em] [&>li]:before:size-[8px] [&>li]:before:rounded-[3px] [&>li]:before:bg-[#055c65] [&>li]:before:content-['']";

type ServicesSectionProps = {
  freePending: boolean;
  plusPending: boolean;
  onChooseFree: () => void;
  onChoosePlus: () => void;
};

export const ServicesSection = ({ freePending, plusPending, onChooseFree, onChoosePlus }: ServicesSectionProps) => {
  const { locale, t } = useLocale();
  const pricing = usePublicPricing();
  const servicesHeaderRef = useRef<HTMLDivElement>(null);
  const [servicesHeaderInView, setServicesHeaderInView] = useState(false);

  useRevealOnceOnIntersect(servicesHeaderRef, setServicesHeaderInView, SCROLL_REVEAL_OBSERVER_INIT);

  const freeCredits = pricing ? formatCreditsCount(pricing.freeSignupCredits, locale) : null;
  const freeDownloads = pricing ? String(estimatePosterDownloads(pricing.freeSignupCredits, pricing.exportCost)) : null;
  const plusCredits = pricing ? formatCreditsCount(pricing.plusCredits, locale) : null;
  const plusDownloads = pricing ? String(estimatePosterDownloads(pricing.plusCredits, pricing.exportCost)) : null;
  const plusPrice = pricing ? formatUsdPrice(pricing.plusPriceUsd) : null;
  const topupPrice = pricing ? formatUsdPrice(pricing.topupUnitPriceUsd) : null;
  const topupCredits = pricing ? formatCreditsCount(pricing.topupCredits, locale) : null;

  const freeFeat1 = freeCredits
    ? applyTemplate(t("homeSvcFreeFeat1"), { credits: freeCredits })
    : t("homeSvcFreeFeat1");

  const freeFeat2 = freeDownloads
    ? applyTemplate(t("homeSvcFreeFeat2"), { downloads: freeDownloads })
    : t("homeSvcFreeFeat2");

  const plusFeat1 = plusCredits
    ? applyTemplate(t("homeSvcPlusFeat1"), { credits: plusCredits })
    : t("homeSvcPlusFeat1");

  const plusFeat2 = plusDownloads
    ? applyTemplate(t("homeSvcPlusFeat2"), { downloads: plusDownloads })
    : t("homeSvcPlusFeat2");

  const plusFeat4 =
    topupPrice && topupCredits
      ? applyTemplate(t("homeSvcPlusFeat4"), { topupPrice, topupCredits })
      : t("homeSvcPlusFeat4");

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

        <div className="mx-auto grid max-w-3xl items-stretch gap-5 sm:grid-cols-2 lg:gap-7 lg:px-1">
          {/* Free */}
          <article className="relative flex min-h-[380px] flex-col justify-between rounded-[50px] bg-white py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[36px] xl:py-10 xl:px-[40px]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                <h3 className="text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:text-[26px] lg:text-[26px] xl:text-[31px]">
                  {t("homeSvcFreeTitle")}
                </h3>
              </div>
              <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                <li>{freeFeat1}</li>
                <li>{freeFeat2}</li>
                <li>{t("homeSvcFreeFeat3")}</li>
              </ul>
            </div>
            <div className="mt-auto flex flex-col items-center gap-2 pt-6 text-center sm:pt-8">
              <p className="text-[34px] font-semibold leading-tight tracking-[0.5px] text-[#00373e]">
                {t("homeSvcFreePrice")}
              </p>
              <PrimaryButton className="-mt-[2px] text-[17px]!" disabled={freePending} onClick={onChooseFree}>
                {freePending ? <Loader2Icon aria-hidden className="size-5 animate-spin" /> : t("homeSvcFreeCta")}
              </PrimaryButton>
            </div>
          </article>

          {/* Plus */}
          <article className="relative flex min-h-[380px] flex-col justify-between overflow-visible rounded-[50px] bg-[#f9e6d0] py-8 px-[32px] sm:min-h-[420px] lg:min-h-[455px] lg:rounded-[60px] lg:py-8 lg:px-[36px] xl:py-10 xl:px-[40px]">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className={SERVICE_CARD_HEADING_BAND_CLASS}>
                <h3 className="inline-flex max-w-full flex-row flex-nowrap items-center gap-2 text-[28px] font-semibold tracking-[0.5px] text-[#00373e] sm:gap-2.5 sm:text-[26px] lg:text-[26px] xl:gap-3 xl:text-[31px]">
                  <span className="shrink-0">{t("homeSvcPlusTitle")}</span>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[#00373e]/12 px-2.5 py-1 font-sans text-[0.55em] font-semibold leading-none tracking-[0.35px] text-[#00373e] sm:px-3 sm:py-1.5">
                    {t("homeSvcPlusBadge")}
                  </span>
                </h3>
              </div>
              <ul className={SERVICE_CARD_FEATURE_LIST_CLASS}>
                <li>{plusFeat1}</li>
                <li>{plusFeat2}</li>
                <li>{t("homeSvcPlusFeat3")}</li>
                <li>{plusFeat4}</li>
              </ul>
            </div>
            <div className="mt-auto flex flex-col items-center gap-2 pt-6 text-center sm:pt-6">
              <p className="text-[34px] font-semibold leading-tight tracking-[0.5px] text-[#00373e]">
                {plusPrice ?? t("homeSvcPlusPrice")}
              </p>
              <span className="relative mt-[6px] mb-[6px] inline-flex overflow-visible">
                <PrimaryButton className="relative z-0 text-[17px]!" disabled={plusPending} onClick={onChoosePlus}>
                  {plusPending ? <Loader2Icon aria-hidden className="size-5 animate-spin" /> : t("homeSvcPlusCta")}
                </PrimaryButton>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt=""
                  className="home-service-pencil-line-in pointer-events-none absolute left-1/2 top-1/2 z-10 h-auto w-[min(242px,calc(100vw-2.5rem))] max-w-[calc(100vw-2.5rem)] select-none"
                  decoding="async"
                  height={121}
                  src={ASSETS.aroundLine}
                  width={242}
                />
              </span>
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#fe5a14]/12 px-2.5 py-[6px] text-[13px] font-semibold leading-none tracking-[0.35px] text-[#fe5a14] sm:text-[14px] xl:px-3">
                {t("homeSvcBestValueBadge")}
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
