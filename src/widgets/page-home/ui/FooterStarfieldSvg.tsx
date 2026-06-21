import { cn } from "@/shared/lib/utils";

export type StarNode = {
  opacity: number;
  r: number;
  x: number;
  y: number;
};

export type ConstellationCluster = {
  lineOpacity: number;
  lines: Array<[number, number]>;
  stars: StarNode[];
};

type FooterStarfieldSvgProps = {
  className: string;
  clusters: ConstellationCluster[];
  scatterStars: StarNode[];
  animationClassName?: string;
};

export const FooterStarfieldSvg = ({
  animationClassName,
  className,
  clusters,
  scatterStars,
}: FooterStarfieldSvgProps) => (
  <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", animationClassName)}>
    <svg
      aria-hidden
      className={cn("absolute top-1/2 left-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2", className)}
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 620 460"
    >
      {clusters.map((cluster, clusterIndex) => (
        <g key={`cluster-${String(clusterIndex)}`}>
          <g opacity={cluster.lineOpacity} stroke="currentColor" strokeLinecap="round" strokeWidth="1">
            {cluster.lines.map(([from, to], lineIndex) => {
              const start = cluster.stars[from];
              const end = cluster.stars[to];

              if (!start || !end) {
                return null;
              }

              return (
                <line
                  key={`line-${String(clusterIndex)}-${String(lineIndex)}`}
                  x1={start.x}
                  x2={end.x}
                  y1={start.y}
                  y2={end.y}
                />
              );
            })}
          </g>
          {cluster.stars.map((star, starIndex) => (
            <circle
              cx={star.x}
              cy={star.y}
              fill="currentColor"
              key={`star-${String(clusterIndex)}-${String(starIndex)}`}
              opacity={star.opacity}
              r={star.r}
            />
          ))}
        </g>
      ))}
      {scatterStars.map((star, index) => (
        <circle
          cx={star.x}
          cy={star.y}
          fill="currentColor"
          key={`scatter-${String(index)}`}
          opacity={star.opacity}
          r={star.r}
        />
      ))}
    </svg>
  </div>
);
