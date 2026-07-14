import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { listProjectTemplates } from "@/shared/api";
import { queryKeys } from "@/shared/lib/query-keys";

import {
  RESOURCES_CONSTELLATION_LEFT_MASK,
  RESOURCES_CONSTELLATION_RIGHT_MASK,
  SCROLL_REVEAL_OBSERVER_INIT,
} from "../constants";
import { HeroHandUnderline } from "../ui/HeroHandUnderline";
import { PrimaryButton } from "../ui/PrimaryButton";
import { type ResourceExampleCardData } from "../ui/ResourceExampleCard";
import { ResourceExamplesCarousel } from "../ui/ResourceExamplesCarousel";
import { RevealSwap } from "../ui/RevealSwap";
import { useRevealOnceOnIntersect } from "../useRevealOnceOnIntersect";

type ResourcesSectionProps = {
  createPending: boolean;
  onCreateFromTemplate: (templateId: string) => void;
  onCreateProject: () => void;
  onOpenExample: (src: string) => void;
};

function toResourceCards(templates: Awaited<ReturnType<typeof listProjectTemplates>>): ResourceExampleCardData[] {
  return templates.map((template) => ({
    templateId: template.id,
    title: template.name,
    desc: template.description,
    preLine: template.description.includes("\n"),
    img: template.thumbUrl,
    previewImg: template.previewUrl,
  }));
}

export const ResourcesSection = ({
  createPending,
  onCreateFromTemplate,
  onCreateProject,
  onOpenExample,
}: ResourcesSectionProps) => {
  const resourcesTitleRef = useRef<HTMLDivElement>(null);
  const [resourcesTitleVisible, setResourcesTitleVisible] = useState(false);
  const coachingTitleRef = useRef<HTMLHeadingElement>(null);
  const [coachingTitleVisible, setCoachingTitleVisible] = useState(false);

  const templatesQuery = useQuery({
    queryKey: queryKeys.projectTemplates,
    queryFn: listProjectTemplates,
    staleTime: 60_000,
  });

  const resourceCards = useMemo(() => toResourceCards(templatesQuery.data ?? []), [templatesQuery.data]);
  const showExamples = !templatesQuery.isLoading && resourceCards.length > 0;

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

      {showExamples ? (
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
              Here are a few ways to put together your star map poster. Use them as a starting point and make your
              version unique!
            </p>
          </div>
          <ResourceExamplesCarousel
            cards={resourceCards}
            createPending={createPending}
            onCreateFromTemplate={onCreateFromTemplate}
            onOpenExample={onOpenExample}
          />
        </div>
      ) : null}
    </section>
  );
};
