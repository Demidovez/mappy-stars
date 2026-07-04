import { useRef, useState } from "react";

import { SCROLL_REVEAL_OBSERVER_INIT } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

export const DigitalNoticeSection = () => {
  const digitalNoticeRef = useRef<HTMLElement>(null);
  const [digitalNoticeVisible, setDigitalNoticeVisible] = useState(false);

  useRevealOnceOnIntersect(digitalNoticeRef, setDigitalNoticeVisible, SCROLL_REVEAL_OBSERVER_INIT);

  return (
    <section className="rounded-[50px] bg-white py-8 sm:py-10 lg:rounded-[60px]" ref={digitalNoticeRef}>
      <p className="mx-auto w-full max-w-full px-4 text-center text-pretty text-[20px] font-medium leading-snug tracking-[0.5px] text-[#00373e] sm:max-w-4xl sm:text-[26px] lg:text-[30px] xl:w-max xl:max-w-none xl:whitespace-nowrap">
        {"Digital poster only: high - quality export — we "}
        <HeroHandUnderline compact strokeBottomOffsetPx={5} strokeReady={digitalNoticeVisible}>
          don’t print
        </HeroHandUnderline>
        !
      </p>
    </section>
  );
};
