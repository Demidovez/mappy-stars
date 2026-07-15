import { STROKE_STYLE_ICON_CLASS } from "./stroke-style-icon-constants";

export const LineStrokeIcon = ({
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
    <svg aria-hidden className={STROKE_STYLE_ICON_CLASS} viewBox="0 0 24 24">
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
