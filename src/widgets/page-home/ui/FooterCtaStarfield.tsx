type StarNode = {
  opacity: number;
  r: number;
  x: number;
  y: number;
};

type ConstellationCluster = {
  lineOpacity: number;
  lines: Array<[number, number]>;
  stars: StarNode[];
};

const SCATTER_STARS: StarNode[] = [
  { x: 52, y: 48, r: 1, opacity: 0.12 },
  { x: 88, y: 92, r: 1.2, opacity: 0.14 },
  { x: 118, y: 58, r: 0.9, opacity: 0.11 },
  { x: 142, y: 168, r: 1.6, opacity: 0.16 },
  { x: 168, y: 124, r: 1.1, opacity: 0.13 },
  { x: 196, y: 72, r: 1.3, opacity: 0.14 },
  { x: 210, y: 118, r: 1, opacity: 0.12 },
  { x: 238, y: 198, r: 1.2, opacity: 0.13 },
  { x: 268, y: 248, r: 1.4, opacity: 0.15 },
  { x: 186, y: 332, r: 1.2, opacity: 0.13 },
  { x: 224, y: 388, r: 1, opacity: 0.12 },
  { x: 278, y: 148, r: 0.9, opacity: 0.11 },
  { x: 302, y: 88, r: 1.4, opacity: 0.15 },
  { x: 334, y: 228, r: 1.1, opacity: 0.13 },
  { x: 362, y: 128, r: 1.2, opacity: 0.14 },
  { x: 398, y: 268, r: 1.3, opacity: 0.14 },
  { x: 428, y: 348, r: 1.1, opacity: 0.12 },
  { x: 468, y: 404, r: 1.5, opacity: 0.16 },
  { x: 498, y: 168, r: 1, opacity: 0.12 },
  { x: 528, y: 312, r: 1.6, opacity: 0.17 },
  { x: 548, y: 312, r: 1.8, opacity: 0.18 },
  { x: 572, y: 388, r: 1.1, opacity: 0.14 },
  { x: 588, y: 148, r: 1.2, opacity: 0.13 },
  { x: 604, y: 228, r: 0.9, opacity: 0.11 },
  { x: 44, y: 268, r: 1.1, opacity: 0.12 },
  { x: 76, y: 348, r: 1.3, opacity: 0.14 },
  { x: 124, y: 408, r: 1, opacity: 0.12 },
  { x: 256, y: 428, r: 1.2, opacity: 0.13 },
  { x: 412, y: 48, r: 1.4, opacity: 0.15 },
  { x: 560, y: 48, r: 1.1, opacity: 0.13 },
  { x: 36, y: 118, r: 0.8, opacity: 0.11 },
  { x: 64, y: 188, r: 1.1, opacity: 0.13 },
  { x: 104, y: 228, r: 0.9, opacity: 0.12 },
  { x: 132, y: 288, r: 1.2, opacity: 0.14 },
  { x: 158, y: 368, r: 1, opacity: 0.12 },
  { x: 178, y: 428, r: 0.9, opacity: 0.11 },
  { x: 208, y: 288, r: 1.1, opacity: 0.13 },
  { x: 228, y: 48, r: 1.2, opacity: 0.14 },
  { x: 248, y: 108, r: 0.8, opacity: 0.11 },
  { x: 288, y: 328, r: 1.3, opacity: 0.14 },
  { x: 312, y: 268, r: 1, opacity: 0.12 },
  { x: 338, y: 408, r: 1.1, opacity: 0.13 },
  { x: 348, y: 188, r: 0.9, opacity: 0.11 },
  { x: 378, y: 88, r: 1.2, opacity: 0.14 },
  { x: 388, y: 428, r: 1, opacity: 0.12 },
  { x: 418, y: 288, r: 1.1, opacity: 0.13 },
  { x: 438, y: 128, r: 0.9, opacity: 0.11 },
  { x: 448, y: 228, r: 1.3, opacity: 0.15 },
  { x: 478, y: 88, r: 1.1, opacity: 0.13 },
  { x: 488, y: 368, r: 1.2, opacity: 0.14 },
  { x: 508, y: 428, r: 0.8, opacity: 0.11 },
  { x: 518, y: 188, r: 1, opacity: 0.12 },
  { x: 538, y: 88, r: 1.1, opacity: 0.13 },
  { x: 558, y: 268, r: 1.2, opacity: 0.14 },
  { x: 578, y: 428, r: 0.9, opacity: 0.11 },
  { x: 598, y: 88, r: 1.1, opacity: 0.13 },
  { x: 612, y: 328, r: 0.8, opacity: 0.11 },
  { x: 28, y: 388, r: 1, opacity: 0.12 },
  { x: 68, y: 428, r: 0.9, opacity: 0.11 },
  { x: 92, y: 308, r: 1.1, opacity: 0.13 },
  { x: 152, y: 48, r: 1.2, opacity: 0.14 },
  { x: 182, y: 208, r: 0.8, opacity: 0.11 },
  { x: 218, y: 348, r: 1.1, opacity: 0.13 },
  { x: 292, y: 408, r: 1, opacity: 0.12 },
  { x: 322, y: 48, r: 0.9, opacity: 0.11 },
  { x: 368, y: 308, r: 1.2, opacity: 0.14 },
  { x: 402, y: 188, r: 1, opacity: 0.12 },
  { x: 432, y: 48, r: 0.8, opacity: 0.11 },
  { x: 462, y: 288, r: 1.1, opacity: 0.13 },
  { x: 492, y: 48, r: 1.2, opacity: 0.14 },
  { x: 522, y: 228, r: 0.9, opacity: 0.11 },
  { x: 562, y: 168, r: 1.1, opacity: 0.13 },
  { x: 582, y: 308, r: 1, opacity: 0.12 },
  { x: 608, y: 408, r: 0.9, opacity: 0.11 },
  { x: 48, y: 158, r: 1.1, opacity: 0.13 },
  { x: 112, y: 188, r: 0.8, opacity: 0.11 },
  { x: 164, y: 298, r: 1.2, opacity: 0.14 },
  { x: 244, y: 178, r: 1, opacity: 0.12 },
  { x: 276, y: 88, r: 0.9, opacity: 0.11 },
  { x: 318, y: 148, r: 1.1, opacity: 0.13 },
  { x: 354, y: 248, r: 1.2, opacity: 0.14 },
  { x: 384, y: 368, r: 0.8, opacity: 0.11 },
  { x: 424, y: 168, r: 1, opacity: 0.12 },
  { x: 454, y: 48, r: 1.1, opacity: 0.13 },
  { x: 504, y: 288, r: 0.9, opacity: 0.11 },
  { x: 544, y: 428, r: 1.2, opacity: 0.14 },
  { x: 596, y: 188, r: 1, opacity: 0.12 },
];

const CLUSTERS: ConstellationCluster[] = [
  {
    lineOpacity: 0.14,
    stars: [
      { x: 452, y: 58, r: 2.4, opacity: 0.3 },
      { x: 498, y: 42, r: 1.6, opacity: 0.24 },
      { x: 534, y: 78, r: 2, opacity: 0.28 },
      { x: 512, y: 118, r: 1.4, opacity: 0.22 },
      { x: 468, y: 102, r: 1.2, opacity: 0.2 },
      { x: 548, y: 108, r: 1.3, opacity: 0.2 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [2, 5],
      [5, 3],
    ],
  },
  {
    lineOpacity: 0.12,
    stars: [
      { x: 388, y: 176, r: 2.2, opacity: 0.26 },
      { x: 428, y: 158, r: 1.5, opacity: 0.22 },
      { x: 456, y: 198, r: 1.8, opacity: 0.24 },
      { x: 418, y: 228, r: 1.3, opacity: 0.2 },
      { x: 372, y: 208, r: 1.1, opacity: 0.18 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [1, 4],
    ],
  },
  {
    lineOpacity: 0.11,
    stars: [
      { x: 318, y: 318, r: 2, opacity: 0.24 },
      { x: 358, y: 298, r: 1.4, opacity: 0.2 },
      { x: 392, y: 338, r: 1.7, opacity: 0.22 },
      { x: 348, y: 368, r: 1.2, opacity: 0.18 },
      { x: 302, y: 352, r: 1.5, opacity: 0.2 },
      { x: 378, y: 388, r: 1.1, opacity: 0.17 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [2, 5],
      [5, 3],
    ],
  },
  {
    lineOpacity: 0.1,
    stars: [
      { x: 520, y: 248, r: 1.6, opacity: 0.22 },
      { x: 556, y: 228, r: 1.2, opacity: 0.18 },
      { x: 584, y: 268, r: 1.9, opacity: 0.24 },
      { x: 542, y: 288, r: 1.3, opacity: 0.19 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  },
  {
    lineOpacity: 0.12,
    stars: [
      { x: 248, y: 168, r: 1.8, opacity: 0.22 },
      { x: 282, y: 148, r: 1.3, opacity: 0.18 },
      { x: 308, y: 182, r: 1.5, opacity: 0.2 },
      { x: 272, y: 208, r: 1.1, opacity: 0.16 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  },
  {
    lineOpacity: 0.11,
    stars: [
      { x: 168, y: 248, r: 1.6, opacity: 0.2 },
      { x: 198, y: 228, r: 1.2, opacity: 0.17 },
      { x: 218, y: 268, r: 1.4, opacity: 0.19 },
      { x: 188, y: 288, r: 1, opacity: 0.15 },
      { x: 148, y: 278, r: 1.3, opacity: 0.17 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ],
  },
  {
    lineOpacity: 0.1,
    stars: [
      { x: 328, y: 48, r: 1.7, opacity: 0.21 },
      { x: 362, y: 68, r: 1.2, opacity: 0.17 },
      { x: 388, y: 38, r: 1.5, opacity: 0.19 },
      { x: 348, y: 98, r: 1.1, opacity: 0.16 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  },
  {
    lineOpacity: 0.11,
    stars: [
      { x: 468, y: 328, r: 1.8, opacity: 0.22 },
      { x: 508, y: 348, r: 1.3, opacity: 0.18 },
      { x: 538, y: 318, r: 1.6, opacity: 0.21 },
      { x: 518, y: 388, r: 1.2, opacity: 0.17 },
      { x: 478, y: 368, r: 1.4, opacity: 0.19 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [1, 3],
    ],
  },
  {
    lineOpacity: 0.09,
    stars: [
      { x: 98, y: 128, r: 1.4, opacity: 0.17 },
      { x: 128, y: 108, r: 1.1, opacity: 0.14 },
      { x: 148, y: 142, r: 1.3, opacity: 0.16 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [0, 2],
    ],
  },
  {
    lineOpacity: 0.1,
    stars: [
      { x: 588, y: 348, r: 1.5, opacity: 0.2 },
      { x: 608, y: 378, r: 1.1, opacity: 0.16 },
      { x: 572, y: 418, r: 1.3, opacity: 0.18 },
      { x: 598, y: 428, r: 1, opacity: 0.15 },
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [0, 2],
    ],
  },
];

export const FooterCtaStarfield = () => (
  <svg
    aria-hidden
    className="pointer-events-none absolute inset-0 h-full w-full text-white"
    preserveAspectRatio="xMidYMid slice"
    viewBox="0 0 620 460"
  >
    {CLUSTERS.map((cluster, clusterIndex) => (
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
    {SCATTER_STARS.map((star, index) => (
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
);
