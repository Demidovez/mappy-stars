/* eslint-disable @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */
import { useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";

import { HERO_CONSTELLATION_1_MASK, HERO_CONSTELLATION_2_MASK, SCROLL_REVEAL_OBSERVER_INIT_EARLY } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

type HeroSectionProps = {
  createPending: boolean;
  onCreateProject: () => void;
};

export const HeroSection = ({ createPending, onCreateProject }: HeroSectionProps) => {
  const { t } = useLocale();
  const heroDecorRef = useRef<HTMLDivElement>(null);
  const [heroDecorVisible, setHeroDecorVisible] = useState(false);

  useRevealOnceOnIntersect(heroDecorRef, setHeroDecorVisible, SCROLL_REVEAL_OBSERVER_INIT_EARLY);

  return (
    <section className="relative overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[70px]" id="home">
      <div
        className="relative z-10 grid min-h-[min(520px,88dvh)] grid-cols-1 items-center gap-8 px-5 py-10 sm:min-h-[520px] sm:gap-10 sm:px-8 sm:py-14 lg:min-h-[668px] lg:grid-cols-2 lg:gap-12 lg:px-14 xl:px-16"
        ref={heroDecorRef}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute left-3 top-4 z-20 h-12 w-12 max-[410px]:h-[2.1rem] max-[410px]:w-[2.1rem] sm:left-5 sm:top-4 sm:h-14 sm:w-14 lg:left-8 lg:top-4 lg:h-20 lg:w-20 xl:left-16 xl:h-[88px] xl:w-[88px] origin-top-left will-change-transform lg:scale-[1.38]"
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={heroDecorVisible}>
            <div className="hero-constellation-float-y h-full w-full">
              <div className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_2_MASK}`} />
            </div>
          </RevealSwap>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute left-[calc(50%-50px)] top-[calc(58%+175px)] z-20 hidden h-16 w-16 -translate-x-1/2 -translate-y-1/2 lg:block lg:h-20 lg:w-20 xl:h-[88px] xl:w-[88px]"
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={heroDecorVisible}>
            <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
              <div
                className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${HERO_CONSTELLATION_1_MASK}`}
              />
            </div>
          </RevealSwap>
        </div>
        <div className="flex w-full flex-col items-start text-left max-lg:items-center max-lg:text-center">
          <h1 className="max-w-[640px] overflow-visible whitespace-pre-line text-balance text-4xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-5xl lg:max-w-none lg:text-[56px] lg:leading-[1.08] xl:text-[64px]">
            <>
              {t("homeHeroTitleLead")}
              <HeroHandUnderline strokeReady={heroDecorVisible}>{t("homeHeroTitleEmphasis")}</HeroHandUnderline>
            </>
          </h1>
          <p className="mt-6 max-w-[564px] text-pretty text-lg leading-normal tracking-[0.5px] text-[#00373e] lg:mt-8 lg:text-xl xl:text-2xl">
            {t("homeHeroSubtitle")}
          </p>
          <div className="mt-8 lg:mt-10">
            <div className="relative inline-block shrink-0">
              <PrimaryButton disabled={createPending} onClick={onCreateProject}>
                {t("homeHeroCta")}
              </PrimaryButton>
              <div
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-full z-10 ml-2 -translate-y-1/2 translate-x-[30px] sm:ml-3 lg:hidden h-12 w-12 max-[410px]:h-[2.1rem] max-[410px]:w-[2.1rem] sm:h-14 sm:w-14"
              >
                <RevealSwap fallback={<div className="h-full w-full" />} visible={heroDecorVisible}>
                  <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
                    <div
                      className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${HERO_CONSTELLATION_1_MASK}`}
                    />
                  </div>
                </RevealSwap>
              </div>
            </div>
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <img
            alt={t("homeHeroPosterAlt")}
            className={`block h-auto w-full max-w-[280px] object-contain sm:max-w-[320px] lg:max-w-[min(420px,100%)] ${heroDecorVisible ? "hero-poster-pop" : "hero-poster-pop-pending"}`}
            decoding="async"
            height={630}
            src="/poster.png"
            width={420}
          />
        </div>
      </div>
    </section>
  );
};
