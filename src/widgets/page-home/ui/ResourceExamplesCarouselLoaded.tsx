import { useResourceExamplesCarousel } from "../hooks/useResourceExamplesCarousel";

import { CarouselNavButton } from "./CarouselNavButton";
import { CarouselScrollProgress } from "./CarouselScrollProgress";
import { ResourceExampleCard, type ResourceExampleCardData } from "./ResourceExampleCard";

export type ResourceExamplesCarouselProps = {
  cards: readonly ResourceExampleCardData[];
  createPending?: boolean;
  onCreateFromTemplate: (templateId: string) => void;
  onOpenExample: (src: string) => void;
};

export const ResourceExamplesCarouselLoaded = ({
  cards,
  createPending,
  onCreateFromTemplate,
  onOpenExample,
}: ResourceExamplesCarouselProps) => {
  const {
    animate,
    containerRef,
    dragOffsetPx,
    handlePointerCancel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleTransitionEnd,
    progress,
    showNext,
    showPrev,
    slideWidthCss,
    swipeEnabled,
    trackItems,
    translateX,
  } = useResourceExamplesCarousel({ itemCount: cards.length });

  const prevLabel = "Previous";
  const nextLabel = "Next";

  return (
    <div>
      <div className="flex items-center gap-3 sm:gap-4 lg:gap-5">
        <div className="hidden min-[475px]:block">
          <CarouselNavButton direction="prev" label={prevLabel} onClick={showPrev} />
        </div>

        <div
          aria-live="polite"
          className="min-w-0 flex-1 overflow-hidden"
          id="resource-examples-carousel"
          ref={containerRef}
        >
          <div
            className={`flex gap-6${animate ? " transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" : ""}${swipeEnabled ? " touch-pan-y select-none" : ""}`}
            onPointerCancel={handlePointerCancel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onTransitionEnd={handleTransitionEnd}
            style={{ transform: `translateX(${translateX}) translateX(${dragOffsetPx}px)` }}
          >
            {trackItems.map((cardIndex, trackIndex) => {
              const card = cards[cardIndex];

              if (!card) {
                return null;
              }

              return (
                <ResourceExampleCard
                  card={card}
                  createPending={createPending}
                  key={`${card.templateId}-track-${String(trackIndex)}`}
                  onCreateFromTemplate={onCreateFromTemplate}
                  onOpenExample={onOpenExample}
                  style={{ width: slideWidthCss }}
                />
              );
            })}
          </div>
        </div>

        <div className="hidden min-[475px]:block">
          <CarouselNavButton direction="next" label={nextLabel} onClick={showNext} />
        </div>
      </div>

      <CarouselScrollProgress progress={progress} />

      <div className="mt-4 hidden justify-center gap-4 max-[474px]:flex">
        <CarouselNavButton direction="prev" label={prevLabel} onClick={showPrev} />
        <CarouselNavButton direction="next" label={nextLabel} onClick={showNext} />
      </div>
    </div>
  );
};
