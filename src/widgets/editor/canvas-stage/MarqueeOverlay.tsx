import { cn } from "@/shared/lib/utils";

export const MarqueeOverlay = ({
  box,
  selectionChromeLight,
  stroke,
}: {
  box: null | { h: number; w: number; x: number; y: number };
  selectionChromeLight: boolean;
  stroke: string;
}) => {
  if (!box || box.w <= 0 || box.h <= 0) {
    return null;
  }

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute z-25", selectionChromeLight ? "bg-white/15" : "bg-[#2198ed]/15")}
      style={{
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        boxShadow: `inset 0 0 0 1px ${stroke}`,
      }}
    />
  );
};
