"use client";

import Lottie, { type LottieRefCurrentProps } from "lottie-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { recolorLottieSvgPurplesToBrand, remapLottiePurplesToBrand } from "../lib/lottie-purple-to-brand";

type CommunityLottieProps = {
  className?: string;
};

export const CommunityLottie = ({ className }: CommunityLottieProps) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const lottieRef = useRef<LottieRefCurrentProps | null>(null);
  const [animationData, setAnimationData] = useState<unknown>(null);
  const [inView, setInView] = useState(false);

  const [reduceMotion, setReduceMotion] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduceMotion(mq.matches);

    mq.addEventListener("change", onChange);

    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;

    if (!el) {
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            io.disconnect();

            return;
          }
        }
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );

    io.observe(el);

    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;

    void fetch("/community-people.json")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Failed to load animation");
        }

        return res.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!cancelled) {
          setAnimationData(remapLottiePurplesToBrand(data));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAnimationData(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!animationData) {
      return;
    }

    let id2: number | undefined;

    const id1 = window.requestAnimationFrame(() => {
      id2 = window.requestAnimationFrame(() => {
        const api = lottieRef.current;

        if (!api) {
          return;
        }

        if (reduceMotion) {
          api.goToAndStop(0, true);

          return;
        }

        if (!inView) {
          api.goToAndStop(0, true);

          return;
        }

        api.goToAndPlay(0, true);
      });
    });

    return () => {
      window.cancelAnimationFrame(id1);

      if (id2 !== undefined) {
        window.cancelAnimationFrame(id2);
      }
    };
  }, [animationData, reduceMotion, inView]);

  useEffect(() => {
    if (!animationData) {
      return;
    }

    const id = window.requestAnimationFrame(() => {
      recolorLottieSvgPurplesToBrand(lottieRef.current?.animationContainerRef.current ?? null);
    });

    return () => window.cancelAnimationFrame(id);
  }, [animationData]);

  const handleDOMLoaded = useCallback(() => {
    recolorLottieSvgPurplesToBrand(lottieRef.current?.animationContainerRef.current ?? null);
  }, []);

  return (
    <div
      className={`flex min-h-[280px] items-center justify-center overflow-hidden lg:min-h-0 ${className ?? ""}`}
      ref={wrapRef}
    >
      {animationData ? (
        <Lottie
          animationData={animationData}
          aria-hidden
          autoplay={false}
          className="h-full w-full min-h-0"
          loop={false}
          lottieRef={lottieRef}
          onDOMLoaded={handleDOMLoaded}
        />
      ) : (
        <div aria-hidden className="h-full min-h-[280px] w-full" />
      )}
    </div>
  );
};
