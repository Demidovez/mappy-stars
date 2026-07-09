import type { CanvasFrameType } from "@/shared/lib/canvas-frame-type";
import type { DividerType } from "@/shared/lib/divider-type";

const ICON_CLASS = "size-5 shrink-0 text-foreground";

type StrokeStyleIconKind =
  | "dash-dot"
  | "dashed"
  | "dotted"
  | "double"
  | "ornate-frame"
  | "shape"
  | "solid"
  | "solid-square";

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

const ShapeStrokeIcon = () => {
  return (
    <svg aria-hidden className={ICON_CLASS} viewBox="0 0 24 24">
      <path d="M4 14c3-4 5-4 8 0s5 4 8 0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M5 10c2-2 3-2 5 0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
      <path d="M14 10c2-2 3-2 5 0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
  );
};

const OrnateFrameIcon = () => {
  return (
    <svg aria-hidden className={ICON_CLASS} viewBox="0 0 24 24">
      <rect fill="none" height="14" stroke="currentColor" strokeWidth="1.5" width="14" x="5" y="5" />
      <path d="M5 5h3v3H5V5zm11 0h3v3h-3V5zm-11 11h3v3H5v-3zm11 0h3v3h-3v-3z" fill="currentColor" />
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
    case "shape":
      return <ShapeStrokeIcon />;
    case "ornate-frame":
      return <OrnateFrameIcon />;
  }
}

function canvasFrameStrokeIcon(kind: Exclude<CanvasFrameType, "nine-slice">) {
  switch (kind) {
    case "solid":
      return <FrameStrokeIcon />;
    case "dashed":
      return <FrameStrokeIcon strokeDasharray="4 3" strokeLinecap="butt" />;
    case "dotted":
      return <FrameStrokeIcon strokeDasharray="1 3" strokeLinecap="round" />;
    case "double":
      return (
        <svg aria-hidden className={ICON_CLASS} viewBox="0 0 24 24">
          <rect fill="none" height="14" stroke="currentColor" strokeWidth="1.5" width="14" x="5" y="5" />
          <rect fill="none" height="10" stroke="currentColor" strokeWidth="1.5" width="10" x="7" y="7" />
        </svg>
      );
  }
}

export function DividerTypeIcon({ type }: { type: DividerType }) {
  if (type === "custom-shape") {
    return strokeStyleTypeIcon("shape");
  }

  return strokeStyleTypeIcon(type);
}

export function CanvasFrameTypeIcon({ type }: { type: CanvasFrameType }) {
  if (type === "nine-slice") {
    return strokeStyleTypeIcon("ornate-frame");
  }

  return canvasFrameStrokeIcon(type);
}
