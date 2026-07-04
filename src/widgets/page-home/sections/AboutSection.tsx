import { useRef, useState } from "react";

import { ABOUT_CONSTELLATION_MASK, SCROLL_REVEAL_OBSERVER_INIT_LATE } from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

type AboutSectionProps = {
  createPending: boolean;
  onCreateProject: () => void;
};

export const AboutSection = ({ createPending, onCreateProject }: AboutSectionProps) => {
  const aboutDecorRef = useRef<HTMLDivElement>(null);
  const [aboutDecorVisible, setAboutDecorVisible] = useState(false);

  useRevealOnceOnIntersect(aboutDecorRef, setAboutDecorVisible, SCROLL_REVEAL_OBSERVER_INIT_LATE);

  return (
    <section
      className="scroll-mt-28 grid gap-12 overflow-x-clip lg:grid-cols-2 lg:items-center lg:gap-16"
      id="about"
      ref={aboutDecorRef}
    >
      <div className="relative mx-auto aspect-550/564 w-full max-w-[550px] overflow-hidden rounded-[50px] bg-[#00373e] lg:rounded-[60px]">
        <div className="absolute bottom-0 left-1/2 h-[87.5%] -translate-x-1/2">
          <div
            className={`flex h-full items-end justify-center ${aboutDecorVisible ? "hero-poster-pop" : "hero-poster-pop-pending"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt=""
              className="max-h-full w-auto max-w-none object-contain object-bottom"
              decoding="async"
              src="/happy-moment.webp"
            />
          </div>
        </div>
      </div>
      <div className="mx-0 max-w-xl scroll-mt-24 space-y-6 text-left max-lg:mx-auto max-lg:text-center" id="therapists">
        <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">How it works</p>
        <h2 className="text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px] lg:leading-tight">
          Create your star map in a minute
        </h2>
        <div className="relative">
          <p className="text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
            {
              "Add your star map, enter the date, time, and place. You’ll see the stars exactly as they were at the best moment of your life. Add a few personal touches — and "
            }
            <HeroHandUnderline compact strokeReady={aboutDecorVisible}>
              you’re done!
            </HeroHandUnderline>
            {" All that’s left is to print it and hang it on the wall."}
          </p>
          <div
            aria-hidden
            className={`pointer-events-none absolute right-0 top-full z-10 mt-3 h-10 w-10 max-sm:right-1 origin-top-right will-change-transform transition-opacity duration-300 sm:h-14 sm:w-14 lg:mt-4 lg:h-16 lg:w-16 lg:scale-[1.38] ${aboutDecorVisible ? "opacity-100" : "opacity-0"}`}
          >
            <RevealSwap fallback={<div className="h-full w-full" />} visible={aboutDecorVisible}>
              <div className="hero-constellation-float-y h-full w-full">
                <div className={`hero-constellation-pop-tl ${ABOUT_CONSTELLATION_MASK}`} />
              </div>
            </RevealSwap>
          </div>
        </div>
        <PrimaryButton className="mt-2 mx-0 max-lg:mx-auto" disabled={createPending} onClick={onCreateProject}>
          Try it
        </PrimaryButton>
      </div>
    </section>
  );
};
