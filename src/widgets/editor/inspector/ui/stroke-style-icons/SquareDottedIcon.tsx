import { STROKE_STYLE_ICON_CLASS } from "./stroke-style-icon-constants";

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

export const SquareDottedIcon = () => {
  return (
    <svg aria-hidden className={STROKE_STYLE_ICON_CLASS} fill="none" viewBox="0 0 24 24">
      {SQUARE_DOTTED_ICON_DOTS.map(([cx, cy]) => (
        <circle cx={cx} cy={cy} fill="currentColor" key={`${cx}-${cy}`} r="1" />
      ))}
    </svg>
  );
};
