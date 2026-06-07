import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";

import { HERO_CONSTELLATION_2_MASK, SCROLL_REVEAL_OBSERVER_INIT } from "../constants";
import {
  HOME_REASON_PAGE_COUNT,
  HOME_REASONS_ROW_LAYOUT_CLASS,
  HomeReasonCardsRow,
  REASON_CAROUSEL_ARROW_BTN_CLASS,
  REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS,
} from "../ui/HomeReasonCardsRow";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

export const TestimonialsSection = () => {
  const { locale, t } = useLocale();
  const reasonsIntroDecorRef = useRef<HTMLDivElement>(null);
  const [reasonsIntroDecorVisible, setReasonsIntroDecorVisible] = useState(false);
  const [reasonsPage, setReasonsPage] = useState(0);
  const [reasonsEnterAnim, setReasonsEnterAnim] = useState<"next" | "none" | "prev">("none");
  const reasonsCardsRef = useRef<HTMLDivElement>(null);
  const reasonsMeasureRowsRef = useRef<HTMLDivElement>(null);
  const [reasonsRowMinHeight, setReasonsRowMinHeight] = useState(0);

  useRevealOnceOnIntersect(reasonsIntroDecorRef, setReasonsIntroDecorVisible, SCROLL_REVEAL_OBSERVER_INIT);

  const recomputeReasonsRowMinHeight = useCallback(() => {
    const root = reasonsMeasureRowsRef.current;

    if (!root) {
      return;
    }

    const rows = root.querySelectorAll<HTMLElement>("[data-home-reasons-measure-row]");

    let max = 0;

    rows.forEach((row) => {
      max = Math.max(max, row.offsetHeight);
    });
    setReasonsRowMinHeight(max);
  }, []);

  useLayoutEffect(() => {
    // Re-measure the tallest carousel page after layout (e.g. locale change) and sync the
    // reserved min-height; this is a DOM-measurement effect, not avoidable derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- measure-then-set is intentional here
    recomputeReasonsRowMinHeight();
  }, [locale, recomputeReasonsRowMinHeight]);

  useEffect(() => {
    const el = reasonsCardsRef.current;

    if (!el) {
      return;
    }

    const ro = new ResizeObserver(() => {
      recomputeReasonsRowMinHeight();
    });

    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [recomputeReasonsRowMinHeight]);

  const showPrevReasons = useCallback(() => {
    setReasonsEnterAnim("prev");
    setReasonsPage((p) => (p - 1 + HOME_REASON_PAGE_COUNT) % HOME_REASON_PAGE_COUNT);
  }, []);

  const showNextReasons = useCallback(() => {
    setReasonsEnterAnim("next");
    setReasonsPage((p) => (p + 1) % HOME_REASON_PAGE_COUNT);
  }, []);

  return (
    <section className="grid gap-12 overflow-x-clip lg:grid-cols-2 lg:gap-16">
      <div className="relative flex w-full min-w-0 flex-col gap-6 lg:max-w-xl" ref={reasonsIntroDecorRef}>
        <p className="relative z-10 text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">
          {t("homeTestimonialsEyebrow")}
        </p>
        <h2 className="relative z-10 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
          {t("homeTestimonialsTitle")}
        </h2>
        <p className="relative z-10 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
          {t("homeTestimonialsIntro")}
        </p>
        <div className="relative z-10 mt-auto flex gap-4 pt-8">
          <button
            aria-controls="home-reasons-cards"
            aria-label={t("homeAriaCarouselPrev")}
            className={REASON_CAROUSEL_ARROW_BTN_CLASS}
            onClick={showPrevReasons}
            type="button"
          >
            <ArrowLeft aria-hidden className="relative z-1 size-[17px] shrink-0 lg:size-5" strokeWidth={1.75} />
          </button>
          <button
            aria-controls="home-reasons-cards"
            aria-label={t("homeAriaCarouselNext")}
            className={REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS}
            onClick={showNextReasons}
            type="button"
          >
            <ArrowRight aria-hidden className="relative z-1 size-[17px] shrink-0 lg:size-5" strokeWidth={1.75} />
          </button>
        </div>
        <div
          aria-hidden
          className={`pointer-events-none absolute bottom-4 right-3 z-0 h-12 w-12 rotate-180 transition-opacity duration-300 max-sm:bottom-3 max-sm:right-2 sm:bottom-[30px] sm:right-[30px] sm:h-16 sm:w-16 lg:h-[72px] lg:w-[72px] ${reasonsIntroDecorVisible ? "opacity-100" : "opacity-0"}`}
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={reasonsIntroDecorVisible}>
            <div className="h-full w-full origin-center will-change-transform lg:scale-[1.38]">
              <div className="hero-constellation-float-y h-full w-full">
                <div className={`hero-constellation-pop-tl ${HERO_CONSTELLATION_2_MASK}`} />
              </div>
            </div>
          </RevealSwap>
        </div>
      </div>
      <div
        aria-live="polite"
        className="relative min-w-0 overflow-hidden"
        id="home-reasons-cards"
        ref={reasonsCardsRef}
      >
        <div
          aria-hidden
          className="pointer-events-none invisible absolute -left-[9999px] top-0 w-full"
          ref={reasonsMeasureRowsRef}
        >
          {Array.from({ length: HOME_REASON_PAGE_COUNT }, (_, pageIndex) => (
            <div className={HOME_REASONS_ROW_LAYOUT_CLASS} data-home-reasons-measure-row key={pageIndex}>
              <HomeReasonCardsRow pageIndex={pageIndex} />
            </div>
          ))}
        </div>
        <div
          className="flex min-h-0 flex-col"
          style={reasonsRowMinHeight > 0 ? { minHeight: reasonsRowMinHeight } : undefined}
        >
          <div
            className={`${HOME_REASONS_ROW_LAYOUT_CLASS} min-h-0 flex-1 ${
              reasonsEnterAnim === "next"
                ? "home-reasons-slide-next"
                : reasonsEnterAnim === "prev"
                  ? "home-reasons-slide-prev"
                  : ""
            }`}
            key={reasonsPage}
          >
            <HomeReasonCardsRow pageIndex={reasonsPage} />
          </div>
        </div>
      </div>
    </section>
  );
};
