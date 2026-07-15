import { STROKE_STYLE_ICON_CLASS } from "./stroke-style-icon-constants";

export const FrameStrokeIcon = ({
  strokeDasharray,
  strokeLinecap = "round",
}: {
  strokeDasharray?: string;
  strokeLinecap?: "butt" | "round";
}) => {
  return (
    <svg aria-hidden className={STROKE_STYLE_ICON_CLASS} viewBox="0 0 24 24">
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
