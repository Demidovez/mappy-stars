import { cn } from "@/shared/lib/utils";

import { type FooterStarfieldVariant, getFooterStarfieldDriftStyle } from "./footer-starfield-drift";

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
  variant: FooterStarfieldVariant;
};

export const FooterStarfieldSvg = ({ className, clusters, scatterStars, variant }: FooterStarfieldSvgProps) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    <svg
      aria-hidden
      className={cn("absolute top-1/2 left-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2", className)}
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 620 460"
    >
      {clusters.map((cluster, clusterIndex) => (
        <g
          className="footer-starfield-drift"
          key={`cluster-${String(clusterIndex)}`}
          style={getFooterStarfieldDriftStyle(clusterIndex, variant)}
        >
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
        <g
          className="footer-starfield-drift"
          key={`scatter-${String(index)}`}
          style={getFooterStarfieldDriftStyle(index + clusters.length, variant)}
        >
          <circle cx={star.x} cy={star.y} fill="currentColor" opacity={star.opacity} r={star.r} />
        </g>
      ))}
    </svg>
  </div>
);
