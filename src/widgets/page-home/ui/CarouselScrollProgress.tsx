import { useEffect, useState } from "react";

type CarouselScrollProgressProps = {
  progress: number;
};

export const CarouselScrollProgress = ({ progress }: CarouselScrollProgressProps) => {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);

    sync();
    mq.addEventListener("change", sync);

    return () => mq.removeEventListener("change", sync);
  }, []);

  const clampedProgress = Math.min(1, Math.max(0, progress));
  const valueNow = Math.round(clampedProgress * 100);

  return (
    <div
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={valueNow}
      className="mx-auto mt-6 h-1 w-[min(280px,60vw)] overflow-hidden rounded-full bg-[#00373e]/15"
      role="progressbar"
    >
      <div
        className={`h-full rounded-full bg-[#00373e]${reduceMotion ? "" : " transition-[width] duration-300 ease-out"}`}
        style={{ width: `${valueNow}%` }}
      />
    </div>
  );
};
