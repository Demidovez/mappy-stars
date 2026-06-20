import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const CAROUSEL_GAP_REM = 1.5;
const SWIPE_AXIS_LOCK_PX = 10;
const SWIPE_COMMIT_RATIO = 0.2;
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

type SwipeGestureState = {
  axis: "horizontal" | "none" | "vertical";
  pointerId: number;
  startX: number;
  startY: number;
};

type UseResourceExamplesCarouselArgs = {
  itemCount: number;
};

export function useResourceExamplesCarousel({ itemCount }: UseResourceExamplesCarouselArgs) {
  const visibleCount = useSyncExternalStore(subscribeVisibleCount, getVisibleCountSnapshot, () => 1);
  const [index, setIndex] = useState(() => getCarouselOffsets(getVisibleCountSnapshot(), itemCount).startIndex);
  const [progressIndex, setProgressIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipTransitionRef = useRef(false);
  const swipeRef = useRef<null | SwipeGestureState>(null);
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
    swipeRef.current = null;
    setDragOffsetPx(0);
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

  const swipeEnabled = visibleCount === 1;

  const finishSwipe = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const swipe = swipeRef.current;

      if (swipe?.pointerId !== event.pointerId) {
        return;
      }

      const wasHorizontal = swipe.axis === "horizontal";

      swipeRef.current = null;

      if (!wasHorizontal) {
        return;
      }

      const dx = event.clientX - swipe.startX;
      const containerWidth = containerRef.current?.offsetWidth ?? 0;
      const threshold = containerWidth * SWIPE_COMMIT_RATIO;

      setDragOffsetPx(0);
      setAnimate(true);

      if (dx < -threshold) {
        showNext();
      } else if (dx > threshold) {
        showPrev();
      }
    },
    [showNext, showPrev],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!swipeEnabled || event.button !== 0) {
        return;
      }

      swipeRef.current = {
        axis: "none",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
      };

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [swipeEnabled],
  );

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;

    if (swipe?.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - swipe.startX;
    const dy = event.clientY - swipe.startY;

    if (swipe.axis === "none") {
      if (Math.abs(dx) < SWIPE_AXIS_LOCK_PX && Math.abs(dy) < SWIPE_AXIS_LOCK_PX) {
        return;
      }

      if (Math.abs(dy) > Math.abs(dx)) {
        swipe.axis = "vertical";

        return;
      }

      swipe.axis = "horizontal";
      setAnimate(false);
    }

    if (swipe.axis === "vertical") {
      return;
    }

    setDragOffsetPx(dx);
  }, []);

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishSwipe(event);
    },
    [finishSwipe],
  );

  const handlePointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishSwipe(event);
    },
    [finishSwipe],
  );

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
    visibleCount,
  };
}
