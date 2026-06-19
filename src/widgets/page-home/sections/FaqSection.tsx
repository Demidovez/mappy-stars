import { Plus } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { FAQ_CONSTELLATION_MASK, SCROLL_REVEAL_OBSERVER_INIT_LATE } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

const FAQ_ITEMS = [
  ["homeFaqQ1", "homeFaqA1"],
  ["homeFaqQ2", "homeFaqA2"],
  ["homeFaqQ3", "homeFaqA3"],
  ["homeFaqQ4", "homeFaqA4"],
  ["homeFaqQ5", "homeFaqA5"],
  ["homeFaqQ6", "homeFaqA6"],
  ["homeFaqQ7", "homeFaqA7"],
] as const;

type FaqItemProps = {
  readonly answerKey: (typeof FAQ_ITEMS)[number][1];
  readonly questionKey: (typeof FAQ_ITEMS)[number][0];
};

const FaqItem = ({ questionKey, answerKey }: FaqItemProps) => {
  const { t } = useLocale();

  const handleToggle = useCallback(
    (event: React.SyntheticEvent<HTMLDetailsElement>) => {
      if (event.currentTarget.open) {
        trackUmamiEvent("faq_expand", { question_key: questionKey });
      }
    },
    [questionKey],
  );

  return (
    <details
      className="group rounded-[30px] bg-white px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
      onToggle={handleToggle}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl text-lg font-medium tracking-[0.5px] text-[#00373e]">
        <span>{t(questionKey)}</span>
        <Plus
          aria-hidden
          className="h-[29px] w-[29px] shrink-0 text-[#00373e] transition-transform duration-200 ease-out group-open:rotate-45"
          strokeWidth={1.75}
        />
      </summary>
      <p className="mt-3 text-base leading-relaxed text-[#00373e]/80">{t(answerKey)}</p>
    </details>
  );
};

export const FaqSection = () => {
  const { t } = useLocale();
  const faqExplosionDecorRef = useRef<HTMLElement>(null);
  const [faqExplosionDecorVisible, setFaqExplosionDecorVisible] = useState(false);

  useRevealOnceOnIntersect(faqExplosionDecorRef, setFaqExplosionDecorVisible, SCROLL_REVEAL_OBSERVER_INIT_LATE);

  return (
    <section
      className="scroll-mt-28 grid gap-12 overflow-x-clip lg:grid-cols-2 lg:gap-16"
      id="faq"
      ref={faqExplosionDecorRef}
    >
      <div className="space-y-6">
        <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">{t("homeFaqEyebrow")}</p>
        <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
          {t("homeFaqTitle")}
        </h2>
        <div className="relative max-w-[476px]">
          <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
            <HeroHandUnderline compact strokeReady={faqExplosionDecorVisible}>
              {t("homeFaqIntroEmphasis")}
            </HeroHandUnderline>
            {t("homeFaqIntroRest")}
          </p>
          <div
            aria-hidden
            className={`pointer-events-none absolute right-0 top-full z-10 mt-3 h-12 w-12 translate-x-6 -translate-y-10 transition-opacity duration-300 max-sm:right-2 max-sm:mt-1 max-sm:translate-x-[-8px] max-sm:-translate-y-[264px] sm:translate-x-10 sm:-translate-y-12 md:translate-x-[80px] md:-translate-y-[80px] sm:h-14 sm:w-14 lg:mt-4 lg:h-[77px] lg:w-[77px] ${faqExplosionDecorVisible ? "opacity-100" : "opacity-0"}`}
          >
            <RevealSwap fallback={<div className="h-full w-full" />} visible={faqExplosionDecorVisible}>
              <div className="h-full w-full origin-top-right will-change-transform lg:scale-[1.38]">
                <div className="faq-constellation-sway-x h-full w-full">
                  <div className="h-full w-full origin-center rotate-30">
                    <div className="faq-constellation-float-y h-full w-full">
                      <div className={`hero-constellation-pop-tl ${FAQ_CONSTELLATION_MASK}`} />
                    </div>
                  </div>
                </div>
              </div>
            </RevealSwap>
          </div>
        </div>
        <div className="relative mt-8 overflow-hidden rounded-[50px] bg-[#f9e6d0] lg:rounded-[60px]">
          <div className="absolute bottom-0 left-0 right-0 h-[65%] rounded-[60px] bg-[#f9e6d0]" />
          <div className="relative flex h-[380px] flex-col px-8 pb-0 pt-8 sm:h-[440px] lg:h-[512px]">
            <div
              className={`flex min-h-0 flex-1 flex-col items-center justify-end ${faqExplosionDecorVisible ? "hero-poster-pop" : "hero-poster-pop-pending"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt=""
                className="h-auto max-h-full w-full max-w-[380px] object-contain object-bottom"
                decoding="async"
                src="/stars-explosion.png"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-4 pt-14 sm:pt-16 lg:pt-28">
        {FAQ_ITEMS.map(([questionKey, answerKey]) => (
          <FaqItem answerKey={answerKey} key={questionKey} questionKey={questionKey} />
        ))}
      </div>
    </section>
  );
};
