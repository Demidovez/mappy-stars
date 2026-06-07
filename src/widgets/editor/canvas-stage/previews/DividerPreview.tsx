import { type DividerElement } from "@/entities/project";

export const DividerPreview = ({ element }: { element: DividerElement }) => {
  const w = Math.max(1, element.width);
  const h = Math.max(1, element.height);
  const color = element.config.color;
  const opacity = element.config.opacity / 100;
  const lineStyle = element.config.lineStyle === "dashed" ? "dashed" : "solid";
  const r = Math.min(w, h) / 2;

  if (lineStyle === "solid") {
    return (
      <svg className="block" height="100%" preserveAspectRatio="none" viewBox={`0 0 ${w} ${h}`} width="100%">
        <title>{element.name}</title>
        <rect fill={color} height={h} opacity={opacity} rx={r} ry={r} width={w} x={0} y={0} />
      </svg>
    );
  }

  const cy = h / 2;
  const dash = Math.max(3, w * 0.08);
  const gap = Math.max(2, dash * 0.45);

  return (
    <svg className="block" height="100%" preserveAspectRatio="none" viewBox={`0 0 ${w} ${h}`} width="100%">
      <title>{element.name}</title>
      <line
        opacity={opacity}
        stroke={color}
        strokeDasharray={`${dash} ${gap}`}
        strokeLinecap="round"
        strokeWidth={h}
        x1={r}
        x2={w - r}
        y1={cy}
        y2={cy}
      />
    </svg>
  );
};
