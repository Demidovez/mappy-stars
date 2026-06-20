import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const CAROUSEL_GAP_REM = 1.5;
const MEDIA_SM = "(min-width: 640px)";
const MEDIA_LG = "(min-width: 1024px)";

function buildTrackItems(itemCount: number, visibleCount: number): number[] {
  if (itemCount === 0) {
    return [];
  }

  const cloneCount = Math.min(visibleCount, itemCount);
  const originals = Array.from({ length: itemCount }, (_, index) => index);
  const leading = originals.slice(itemCount - cloneCount);
  const trailing = originals.slice(0, cloneCount);

  return [...leading, ...originals, ...trailing];
}

function getCarouselOffsets(visibleCount: number, itemCount: number) {
  const cloneCount = Math.min(visibleCount, itemCount);

  return {
    loopResetIndex: cloneCount + itemCount,
    startIndex: cloneCount,
  };
}

function resolveVisibleCount(width: number): number {
  if (width >= 1024) {
    return 3;
  }

  if (width >= 640) {
    return 2;
  }

  return 1;
}

function getVisibleCountSnapshot(): number {
  return resolveVisibleCount(window.innerWidth);
}

function subscribeVisibleCount(onStoreChange: () => void): () => void {
  const mediaQueries = [window.matchMedia(MEDIA_SM), window.matchMedia(MEDIA_LG)];

  mediaQueries.forEach((mediaQuery) => mediaQuery.addEventListener("change", onStoreChange));
  window.addEventListener("resize", onStoreChange);

  return () => {
    mediaQueries.forEach((mediaQuery) => mediaQuery.removeEventListener("change", onStoreChange));
    window.removeEventListener("resize", onStoreChange);
  };
}

type UseResourceExamplesCarouselArgs = {
  itemCount: number;
};

export function useResourceExamplesCarousel({ itemCount }: UseResourceExamplesCarouselArgs) {
  const visibleCount = useSyncExternalStore(subscribeVisibleCount, getVisibleCountSnapshot, () => 1);
  const [index, setIndex] = useState(() => getCarouselOffsets(getVisibleCountSnapshot(), itemCount).startIndex);
  const [progressIndex, setProgressIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const skipTransitionRef = useRef(false);
  const previousVisibleCountRef = useRef(visibleCount);
  const { loopResetIndex, startIndex } = getCarouselOffsets(visibleCount, itemCount);
  const maxIndex = Math.max(0, itemCount - visibleCount);
  const progress = maxIndex === 0 ? 1 : progressIndex / maxIndex;
  const trackItems = buildTrackItems(itemCount, visibleCount);

  useLayoutEffect(() => {
    if (previousVisibleCountRef.current === visibleCount) {
      return;
    }

    const nextOffsets = getCarouselOffsets(visibleCount, itemCount);
    const nextMaxIndex = Math.max(0, itemCount - visibleCount);

    previousVisibleCountRef.current = visibleCount;
    setIndex(nextOffsets.startIndex);
    setProgressIndex((current) => Math.min(current, nextMaxIndex));
  }, [itemCount, visibleCount]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);

    sync();
    mq.addEventListener("change", sync);

    return () => mq.removeEventListener("change", sync);
  }, []);

  const jumpWithoutAnimation = useCallback((nextIndex: number) => {
    skipTransitionRef.current = true;
    setAnimate(false);
    setIndex(nextIndex);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setAnimate(true);
        skipTransitionRef.current = false;
      });
    });
  }, []);

  const showNext = useCallback(() => {
    if (itemCount === 0) {
      return;
    }

    if (index >= loopResetIndex) {
      jumpWithoutAnimation(startIndex);
      setProgressIndex(0);

      return;
    }

    const nextIndex = index + 1;
    const nextProgress = (progressIndex + 1) % (maxIndex + 1);

    if (reduceMotion && nextIndex >= loopResetIndex) {
      jumpWithoutAnimation(startIndex);
      setProgressIndex(0);

      return;
    }

    if (nextIndex >= loopResetIndex) {
      setIndex(nextIndex);

      return;
    }

    setProgressIndex(nextProgress);
    setIndex(nextIndex);
  }, [index, itemCount, jumpWithoutAnimation, loopResetIndex, maxIndex, progressIndex, reduceMotion, startIndex]);

  const showPrev = useCallback(() => {
    if (itemCount === 0) {
      return;
    }

    if (index <= startIndex) {
      jumpWithoutAnimation(loopResetIndex);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIndex(loopResetIndex - 1);
          setProgressIndex(maxIndex);
        });
      });

      return;
    }

    setProgressIndex((current) => (current - 1 + (maxIndex + 1)) % (maxIndex + 1));
    setIndex(index - 1);
  }, [index, itemCount, jumpWithoutAnimation, loopResetIndex, maxIndex, startIndex]);

  const handleTransitionEnd = useCallback(
    (event: React.TransitionEvent<HTMLDivElement>) => {
      if (event.propertyName !== "transform") {
        return;
      }

      if (skipTransitionRef.current) {
        return;
      }

      if (index >= loopResetIndex) {
        jumpWithoutAnimation(startIndex);
        setProgressIndex(0);
      }
    },
    [index, jumpWithoutAnimation, loopResetIndex, startIndex],
  );

  const slideWidthCss = `calc((100% - ${visibleCount - 1} * ${CAROUSEL_GAP_REM}rem) / ${visibleCount})`;
  const translateX = `calc(-${index} * ((100% + ${CAROUSEL_GAP_REM}rem) / ${visibleCount}))`;

  return {
    animate: animate && !reduceMotion,
    handleTransitionEnd,
    progress,
    showNext,
    showPrev,
    slideWidthCss,
    trackItems,
    translateX,
    visibleCount,
  };
}
