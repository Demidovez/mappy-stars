import { type PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";
import { cn } from "@/shared/lib/utils";

const DOT_POSITION_CLASS: Record<PosterBackgroundObjectPosition, string> = {
  center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  top: "left-1/2 top-0.5 -translate-x-1/2",
  bottom: "left-1/2 bottom-0.5 -translate-x-1/2",
  left: "left-0.5 top-1/2 -translate-y-1/2",
  right: "right-0.5 top-1/2 -translate-y-1/2",
  topLeft: "left-0.5 top-0.5",
  topRight: "right-0.5 top-0.5",
  bottomLeft: "left-0.5 bottom-0.5",
  bottomRight: "right-0.5 bottom-0.5",
};

const DOT_POSITION_CLASS_LG: Record<PosterBackgroundObjectPosition, string> = {
  center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  top: "left-1/2 top-1 -translate-x-1/2",
  bottom: "left-1/2 bottom-1 -translate-x-1/2",
  left: "left-1 top-1/2 -translate-y-1/2",
  right: "right-1 top-1/2 -translate-y-1/2",
  topLeft: "left-1 top-1",
  topRight: "right-1 top-1",
  bottomLeft: "left-1 bottom-1",
  bottomRight: "right-1 bottom-1",
};

const DOT_POSITION_CLASS_XL: Record<PosterBackgroundObjectPosition, string> = {
  center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  top: "left-1/2 top-1.5 -translate-x-1/2",
  bottom: "left-1/2 bottom-1.5 -translate-x-1/2",
  left: "left-1.5 top-1/2 -translate-y-1/2",
  right: "right-1.5 top-1/2 -translate-y-1/2",
  topLeft: "left-1.5 top-1.5",
  topRight: "right-1.5 top-1.5",
  bottomLeft: "left-1.5 bottom-1.5",
  bottomRight: "right-1.5 bottom-1.5",
};

const ICON_BORDER_CLASS = {
  default: "border border-input",
  lg: "border border-input",
  xl: "border-0",
} as const;

const ICON_SIZE_CLASS = {
  default: "size-4 rounded-[3px]",
  lg: "size-6 rounded-[4px]",
  xl: "size-12 rounded-lg",
} as const;

const DOT_SIZE_CLASS = {
  default: "size-1.5",
  lg: "size-2",
  xl: "size-2.5",
} as const;

export const ObjectPositionIcon = ({
  position,
  className,
  size = "default",
}: {
  position: PosterBackgroundObjectPosition;
  className?: string;
  size?: "default" | "lg" | "xl";
}) => {
  const dotPositionClass =
    size === "xl"
      ? DOT_POSITION_CLASS_XL[position]
      : size === "lg"
        ? DOT_POSITION_CLASS_LG[position]
        : DOT_POSITION_CLASS[position];

  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0", ICON_BORDER_CLASS[size], ICON_SIZE_CLASS[size], className)}
    >
      <span className={cn("absolute rounded-full bg-current", DOT_SIZE_CLASS[size], dotPositionClass)} />
    </span>
  );
};
