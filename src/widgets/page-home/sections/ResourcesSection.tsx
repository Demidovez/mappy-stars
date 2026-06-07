import { useCallback, useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";

import {
  RESOURCE_EXAMPLE_IMAGES,
  RESOURCES_CONSTELLATION_LEFT_MASK,
  RESOURCES_CONSTELLATION_RIGHT_MASK,
  SCROLL_REVEAL_OBSERVER_INIT,
} from "../constants";
import { AccentButton } from "../ui/AccentButton";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { ResourceExampleThumb } from "../ui/ResourceExampleThumb";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

const RESOURCE_CARDS = [
  { title: "homeResArticlesTitle", desc: "homeResArticlesDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[0] },
  { title: "homeResMeditationTitle", desc: "homeResMeditationDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[1] },
  { title: "homeResWebinarsTitle", desc: "homeResWebinarsDesc", preLine: true, img: RESOURCE_EXAMPLE_IMAGES[2] },
  { title: "homeResMinimalTitle", desc: "homeResMinimalDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[3] },
  { title: "homeResFocusTitle", desc: "homeResFocusDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[4] },
  { title: "homeResKeepsakeTitle", desc: "homeResKeepsakeDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[5] },
  { title: "homeResAtlasTitle", desc: "homeResAtlasDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[6] },
  { title: "homeResMonogramTitle", desc: "homeResMonogramDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[7] },
  { title: "homeResHorizonTitle", desc: "homeResHorizonDesc", preLine: false, img: RESOURCE_EXAMPLE_IMAGES[8] },
] as const;

type ResourcesSectionProps = {
  createPending: boolean;
  onCreateProject: () => void;
  onOpenExample: (src: string) => void;
};

export const ResourcesSection = ({ createPending, onCreateProject, onOpenExample }: ResourcesSectionProps) => {
  const { t } = useLocale();
  const resourcesTitleRef = useRef<HTMLDivElement>(null);
  const [resourcesTitleVisible, setResourcesTitleVisible] = useState(false);
  const coachingTitleRef = useRef<HTMLHeadingElement>(null);
  const [coachingTitleVisible, setCoachingTitleVisible] = useState(false);

  useRevealOnceOnIntersect(resourcesTitleRef, setResourcesTitleVisible, SCROLL_REVEAL_OBSERVER_INIT);
  useRevealOnceOnIntersect(coachingTitleRef, setCoachingTitleVisible, SCROLL_REVEAL_OBSERVER_INIT);

  const handleNoOp = useCallback(() => {}, []);

  return (
    <section className="relative scroll-mt-28 overflow-x-clip" id="resources">
      <article className="relative z-10 mb-10 overflow-hidden rounded-[50px] bg-white lg:flex lg:min-h-[455px] lg:rounded-[60px] lg:mb-12">
        <div className="flex w-full min-w-0 flex-col justify-center gap-6 p-8 lg:shrink-0 lg:basis-1/2 lg:p-12">
          <h3
            className="text-[26px] font-semibold tracking-[0.5px] text-[#00373e] lg:text-[34px]"
            ref={coachingTitleRef}
          >
            {t("homeSvcCoachingTitleBefore")}
            <HeroHandUnderline compact strokeBottomOffsetPx={4} strokeReady={coachingTitleVisible}>
              {t("homeSvcCoachingTitleEmphasis")}
            </HeroHandUnderline>
            {t("homeSvcCoachingTitleAfter")}
          </h3>
          <div className="w-full max-w-full space-y-4 text-[17px] leading-[22px] tracking-[0.5px] text-[#00373e] lg:max-w-[617px]">
            <p>{t("homeSvcCoachingP1")}</p>
            <p>{t("homeSvcCoachingP2")}</p>
          </div>
          <PrimaryButton className="mt-2 w-fit !text-[17px]" disabled={createPending} onClick={onCreateProject}>
            {t("homeAboutCta")}
          </PrimaryButton>
        </div>
        <div className="relative w-full min-w-0 overflow-hidden bg-white lg:min-h-[455px] lg:shrink-0 lg:basis-1/2">
          <div className="flex w-full items-center justify-center p-[30px] max-lg:relative lg:absolute lg:inset-0">
            <video
              aria-hidden
              autoPlay
              className="h-auto w-full min-w-0 overflow-hidden object-contain rounded-[32px] max-lg:max-h-none lg:max-h-full lg:rounded-[40px]"
              loop
              muted
              playsInline
              preload="auto"
            >
              <source src="/video-1.mp4" type="video/mp4" />
            </video>
          </div>
        </div>
      </article>
      <div className="relative z-10 scroll-mt-28 space-y-10 overflow-x-clip pt-[30px]" id="examples">
        <div
          aria-hidden
          className="pointer-events-none absolute left-2 z-0 block h-14 w-14 max-[1024px]:top-14 max-[1024px]:-translate-y-[75px] max-[1024px]:origin-top-left max-[1024px]:scale-[0.8] sm:max-[1024px]:top-20 sm:left-4 sm:h-16 sm:w-16 min-[1025px]:top-4 min-[1025px]:translate-y-[125px] min-[1025px]:sm:top-6 lg:left-0 lg:top-8 xl:left-2 xl:h-[88px] xl:w-[88px]"
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={resourcesTitleVisible}>
            <div className="hero-constellation-float-y h-full w-full">
              <div className={`hero-constellation-pop-tl ${RESOURCES_CONSTELLATION_LEFT_MASK}`} />
            </div>
          </RevealSwap>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute right-2 top-14 z-0 block h-14 w-14 -translate-y-[75px] max-[1024px]:origin-top-right max-[1024px]:scale-[0.8] sm:right-4 sm:top-20 sm:h-16 sm:w-16 lg:right-0 lg:top-24 xl:right-2 xl:h-[88px] xl:w-[88px]"
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={resourcesTitleVisible}>
            <div className="hero-constellation-float-y--opposite hero-constellation-float-y--late h-full w-full">
              <div
                className={`hero-constellation-pop-plain hero-constellation-pop-plain--late ${RESOURCES_CONSTELLATION_RIGHT_MASK}`}
              />
            </div>
          </RevealSwap>
        </div>
        <div className="relative z-10 mx-auto max-w-3xl text-center" ref={resourcesTitleRef}>
          <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">{t("homeResourcesEyebrow")}</p>
          <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
            {t("homeResourcesTitleBefore")}
            <HeroHandUnderline strokeBottomOffsetPx={-5} strokeReady={resourcesTitleVisible}>
              {t("homeResourcesTitleEmphasis")}
            </HeroHandUnderline>
            {t("homeResourcesTitleAfter")}
          </h2>
          <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
            {t("homeResourcesIntro")}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {RESOURCE_CARDS.map((card) => (
            <article
              className="flex min-h-[404px] flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10"
              key={card.title}
            >
              <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">{t(card.title)}</h3>
              <p
                className={`mt-4 flex-1 text-lg leading-[26px] tracking-[0.5px] text-[#00373e]${
                  card.preLine ? " whitespace-pre-line" : ""
                }`}
              >
                {t(card.desc)}
              </p>
              <ResourceExampleThumb onOpen={onOpenExample} openLabel={t("homeAriaOpenExamplePreview")} src={card.img} />
              <div className="mt-8 flex justify-center">
                <AccentButton bg="#efc01d" onClick={handleNoOp}>
                  {t("homeBtnUse")}
                </AccentButton>
              </div>
            </article>
          ))}
        </div>
        <div className="-mb-[35px] flex justify-center pt-4">
          <button
            className="inline-flex h-[54px] min-w-[180px] cursor-pointer items-center justify-center rounded-[100px] bg-white px-10 text-[20px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/[0.06]"
            onClick={handleNoOp}
            type="button"
          >
            {t("homeResourcesMoreBtn")}
          </button>
        </div>
      </div>
    </section>
  );
};
