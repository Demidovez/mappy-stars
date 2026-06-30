import { type DividerElement } from "@/entities/project";
import {
  buildDividerLineRenderSpec,
  coerceDividerLineStyle,
  coerceDividerPattern,
  type DividerStrokeLine,
} from "@/shared/lib/divider-line-style";

function dividerStrokeLineKey(line: DividerStrokeLine): string {
  return `${line.x1}-${line.y1}-${line.x2}-${line.y2}-${line.strokeWidth}-${line.strokeDasharray ?? "solid"}-${line.strokeLinecap ?? "butt"}`;
}

export const DividerPreview = ({ element }: { element: DividerElement }) => {
  const w = Math.max(1, element.width);
  const h = Math.max(1, element.height);
  const color = element.config.color;
  const opacity = element.config.opacity / 100;

  const spec = buildDividerLineRenderSpec(
    coerceDividerLineStyle(element.config.lineStyle),
    w,
    h,
    coerceDividerPattern(element.config.pattern),
  );

  if (spec.kind === "fill-rect") {
    return (
      <svg className="block" height="100%" preserveAspectRatio="none" viewBox={`0 0 ${w} ${h}`} width="100%">
        <title>{element.name}</title>
        <rect fill={color} height={spec.h} opacity={opacity} rx={spec.rx} ry={spec.rx} width={spec.w} x={0} y={0} />
      </svg>
    );
  }

  return (
    <svg className="block" height="100%" preserveAspectRatio="none" viewBox={`0 0 ${w} ${h}`} width="100%">
      <title>{element.name}</title>
      {spec.lines.map((line) => (
        <line
          key={dividerStrokeLineKey(line)}
          opacity={opacity}
          stroke={color}
          strokeDasharray={line.strokeDasharray}
          strokeLinecap={line.strokeLinecap}
          strokeWidth={line.strokeWidth}
          x1={line.x1}
          x2={line.x2}
          y1={line.y1}
          y2={line.y2}
        />
      ))}
    </svg>
  );
};
