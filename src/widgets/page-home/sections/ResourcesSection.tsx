import { useRef, useState } from "react";

import {
  RESOURCE_EXAMPLE_IMAGES,
  RESOURCES_CONSTELLATION_LEFT_MASK,
  RESOURCES_CONSTELLATION_RIGHT_MASK,
  SCROLL_REVEAL_OBSERVER_INIT,
} from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { ResourceExamplesCarousel } from "../ui/ResourceExamplesCarousel";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

const RESOURCE_CARDS = [
  {
    title: "Classic",
    desc: "Clean balanced layout — a familiar star map poster done right.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[0],
  },
  {
    title: "Tenderness",
    desc: "Soft tones and gentle type for a quiet, tender moment.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[1],
  },
  {
    title: "Night",
    desc: "Dark sky, bright stars —\nbold night look for your memory.",
    preLine: true,
    img: RESOURCE_EXAMPLE_IMAGES[2],
  },
  {
    title: "Minimal",
    desc: "White space and one short line — the star map stays center stage.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[3],
  },
  {
    title: "Focus",
    desc: "Oversized date, bold stars — everything else steps back.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[4],
  },
  {
    title: "Keepsake",
    desc: "Neat frame, handwritten caption — like a postcard to keep.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[5],
  },
  {
    title: "Atlas",
    desc: "Wide layout, slim legend — coords, quote, and tiny star notes.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[6],
  },
  {
    title: "Monogram",
    desc: "Corner monogram with your initials — the sky feels personal.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[7],
  },
  {
    title: "Horizon",
    desc: "Soft horizon grounds the map; the title floats above it.",
    preLine: false,
    img: RESOURCE_EXAMPLE_IMAGES[8],
  },
] as const;

type ResourcesSectionProps = {
  createPending: boolean;
  onCreateProject: () => void;
  onOpenExample: (src: string) => void;
};

export const ResourcesSection = ({ createPending, onCreateProject, onOpenExample }: ResourcesSectionProps) => {
  const resourcesTitleRef = useRef<HTMLDivElement>(null);
  const [resourcesTitleVisible, setResourcesTitleVisible] = useState(false);
  const coachingTitleRef = useRef<HTMLHeadingElement>(null);
  const [coachingTitleVisible, setCoachingTitleVisible] = useState(false);

  useRevealOnceOnIntersect(resourcesTitleRef, setResourcesTitleVisible, SCROLL_REVEAL_OBSERVER_INIT);
  useRevealOnceOnIntersect(coachingTitleRef, setCoachingTitleVisible, SCROLL_REVEAL_OBSERVER_INIT);

  return (
    <section className="relative scroll-mt-28 overflow-x-clip" id="resources">
      <article className="relative z-10 mb-10 overflow-hidden rounded-[50px] bg-white lg:flex lg:min-h-[455px] lg:rounded-[60px] lg:mb-12">
        <div className="flex w-full min-w-0 flex-col justify-center gap-6 p-8 lg:shrink-0 lg:basis-1/2 lg:p-12">
          <h3
            className="text-[26px] font-semibold tracking-[0.5px] text-[#00373e] lg:text-[34px]"
            ref={coachingTitleRef}
          >
            {"Simple "}
            <HeroHandUnderline compact strokeBottomOffsetPx={4} strokeReady={coachingTitleVisible}>
              builder
            </HeroHandUnderline>
            {" & editor"}
          </h3>
          <div className="w-full max-w-full space-y-4 text-[17px] leading-[22px] tracking-[0.5px] text-[#00373e] lg:max-w-[617px]">
            <p>
              An online editor for star map posters: enter the date, time, and place — and see the stars exactly as they
              were at your special moment.
            </p>
            <p>
              Add captions, layers, and finishing touches, arrange the layout, and download a print - ready file — all
              in the browser, with no extra apps.
            </p>
          </div>
          <PrimaryButton className="mt-2 w-fit text-[17px]!" disabled={createPending} onClick={onCreateProject}>
            Try it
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
          className="pointer-events-none absolute left-2 z-0 block h-14 w-14 max-[1024px]:top-14 max-[1024px]:translate-y-[-75px] max-[1024px]:origin-top-left max-[1024px]:scale-[0.8] sm:max-[1024px]:top-20 sm:left-4 sm:h-16 sm:w-16 min-[1025px]:top-4 min-[1025px]:translate-y-[125px] min-[1025px]:sm:top-6 lg:left-0 lg:top-8 xl:left-2 xl:h-[88px] xl:w-[88px]"
        >
          <RevealSwap fallback={<div className="h-full w-full" />} visible={resourcesTitleVisible}>
            <div className="hero-constellation-float-y h-full w-full">
              <div className={`hero-constellation-pop-tl ${RESOURCES_CONSTELLATION_LEFT_MASK}`} />
            </div>
          </RevealSwap>
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute right-2 top-14 z-0 block h-14 w-14 translate-y-[-75px] max-[1024px]:origin-top-right max-[1024px]:scale-[0.8] sm:right-4 sm:top-20 sm:h-16 sm:w-16 lg:right-0 lg:top-24 xl:right-2 xl:h-[88px] xl:w-[88px]"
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
          <p className="text-sm font-medium uppercase tracking-[0.5px] text-[#00373e]">For inspiration</p>
          <h2 className="mt-4 text-balance text-4xl font-bold tracking-[0.5px] text-[#00373e] lg:text-[52px]">
            {"Examples for your "}
            <HeroHandUnderline strokeBottomOffsetPx={-5} strokeReady={resourcesTitleVisible}>
              ideas
            </HeroHandUnderline>
            {" and plans"}
          </h2>
          <p className="mt-4 text-lg leading-[34px] tracking-[0.5px] text-[#00373e] lg:text-[22px]">
            Here are a few ways to put together your star map poster. Use them as a starting point and make your version
            unique!
          </p>
        </div>
        <ResourceExamplesCarousel cards={RESOURCE_CARDS} onOpenExample={onOpenExample} />
      </div>
    </section>
  );
};
