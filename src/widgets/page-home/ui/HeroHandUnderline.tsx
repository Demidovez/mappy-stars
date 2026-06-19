type HeroHandUnderlineProps = {
  children: React.ReactNode;
  compact?: boolean;
  /** Drops reserved padding below the word (tighter multi-line headings; stroke unchanged). */
  flush?: boolean;
  strokeBottomOffsetPx?: number;
  /** When false, stroke stays hidden until true (e.g. after scroll into view). */
  strokeReady?: boolean;
};

/** Loose marker-style stroke under emphasized text (`compact` avoids extra line gap in body copy). */
export const HeroHandUnderline = ({
  children,
  compact = false,
  flush = false,
  strokeReady = true,
  /** Moves the stroke down (px); positive = lower on screen. */
  strokeBottomOffsetPx = 0,
}: HeroHandUnderlineProps) => {
  const reserveBottomSpace = !compact && !flush;

  return (
    <span
      className={`relative inline-block overflow-visible ${reserveBottomSpace ? "pb-[0.4em]" : flush ? "pb-[0.2em]" : "pb-0"}`}
    >
      {children}
      <svg
        aria-hidden
        className={`pointer-events-none absolute left-1/2 w-[calc(100%+0.4em)] min-w-[2.85em] -translate-x-1/2 overflow-visible ${compact ? "h-[0.36em]" : "h-[0.42em]"}`}
        fill="none"
        preserveAspectRatio="none"
        style={{ bottom: -strokeBottomOffsetPx }}
        viewBox="-10 -6 180 36"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className={strokeReady ? "hero-hand-underline-path" : undefined}
          d="M5 16c18-9 36 9 58 2s42-10 62 5 28-7 35-10"
          opacity={strokeReady ? 0.92 : 0}
          pathLength={1}
          stroke="#e6c419"
          strokeDasharray={strokeReady ? undefined : 1}
          strokeDashoffset={strokeReady ? undefined : 1}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={compact ? 9 : 5}
          vectorEffect="nonScalingStroke"
        />
      </svg>
    </span>
  );
};
