import { PaletteIcon, SquareDashed } from "lucide-react";

import type { CanvasFrameType } from "@/shared/lib/canvas-frame-type";
import type { DividerType } from "@/shared/lib/divider-type";

const ICON_CLASS = "size-5 shrink-0 text-foreground";

const CustomTypePaletteIcon = () => {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center">
      <PaletteIcon aria-hidden className="size-[17px] translate-x-0.4 text-foreground" />
    </span>
  );
};

type StrokeStyleIconKind = "dash-dot" | "dashed" | "dotted" | "double" | "solid" | "solid-square";

const LineStrokeIcon = ({
  strokeDasharray,
  strokeLinecap = "round",
  y1 = 12,
  y2 = 12,
  secondLine,
}: {
  secondLine?: { y1: number; y2: number };
  strokeDasharray?: string;
  strokeLinecap?: "butt" | "round";
  y1?: number;
  y2?: number;
}) => {
  return (
    <svg aria-hidden className={ICON_CLASS} viewBox="0 0 24 24">
      <line
        stroke="currentColor"
        strokeDasharray={strokeDasharray}
        strokeLinecap={strokeLinecap}
        strokeWidth="2"
        x1="3"
        x2="21"
        y1={y1}
        y2={y2}
      />
      {secondLine ? (
        <line
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
          x1="3"
          x2="21"
          y1={secondLine.y1}
          y2={secondLine.y2}
        />
      ) : null}
    </svg>
  );
};

// Dot centers follow the same rounded-square layout as Lucide's square-dashed.
const SQUARE_DOTTED_ICON_DOTS: Array<[number, number]> = [
  [4, 4],
  [9.5, 3],
  [14.5, 3],
  [20, 4],
  [21, 9.5],
  [21, 14.5],
  [20, 20],
  [14.5, 21],
  [9.5, 21],
  [4, 20],
  [3, 14.5],
  [3, 9.5],
];

const SquareDottedIcon = () => {
  return (
    <svg aria-hidden className={ICON_CLASS} fill="none" viewBox="0 0 24 24">
      {SQUARE_DOTTED_ICON_DOTS.map(([cx, cy]) => (
        <circle cx={cx} cy={cy} fill="currentColor" key={`${cx}-${cy}`} r="1" />
      ))}
    </svg>
  );
};

const FrameStrokeIcon = ({
  strokeDasharray,
  strokeLinecap = "round",
}: {
  strokeDasharray?: string;
  strokeLinecap?: "butt" | "round";
}) => {
  return (
    <svg aria-hidden className={ICON_CLASS} viewBox="0 0 24 24">
      <rect
        fill="none"
        height="14"
        rx="1"
        ry="1"
        stroke="currentColor"
        strokeDasharray={strokeDasharray}
        strokeLinecap={strokeLinecap}
        strokeWidth="2"
        width="14"
        x="5"
        y="5"
      />
    </svg>
  );
};

function strokeStyleTypeIcon(kind: StrokeStyleIconKind) {
  switch (kind) {
    case "solid":
      return <LineStrokeIcon />;
    case "solid-square":
      return <LineStrokeIcon strokeLinecap="butt" />;
    case "dashed":
      return <LineStrokeIcon strokeDasharray="4 3" strokeLinecap="butt" />;
    case "dotted":
      return <LineStrokeIcon strokeDasharray="1 3" strokeLinecap="round" />;
    case "dash-dot":
      return <LineStrokeIcon strokeDasharray="5 3 1 3" strokeLinecap="round" />;
    case "double":
      return <LineStrokeIcon secondLine={{ y1: 16, y2: 16 }} y1={8} y2={8} />;
  }
}

function canvasFrameStrokeIcon(kind: Exclude<CanvasFrameType, "nine-slice">) {
  switch (kind) {
    case "solid":
      return <FrameStrokeIcon />;
    case "dashed":
      return <SquareDashed aria-hidden className={ICON_CLASS} />;
    case "dotted":
      return <SquareDottedIcon />;
    case "double":
      return (
        <svg aria-hidden className={ICON_CLASS} viewBox="0 0 24 24">
          <rect fill="none" height="14" stroke="currentColor" strokeWidth="1.5" width="14" x="5" y="5" />
          <rect fill="none" height="10" stroke="currentColor" strokeWidth="1.5" width="10" x="7" y="7" />
        </svg>
      );
  }
}

export const DividerTypeIcon = ({ type }: { type: DividerType }) => {
  if (type === "custom-shape") {
    return <CustomTypePaletteIcon />;
  }

  return strokeStyleTypeIcon(type);
};

export const CanvasFrameTypeIcon = ({ type }: { type: CanvasFrameType }) => {
  if (type === "nine-slice") {
    return <CustomTypePaletteIcon />;
  }

  return canvasFrameStrokeIcon(type);
};
