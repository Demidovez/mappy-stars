const HOME_REASON_CARD_KEYS = [
  [
    "“A star map poster is a thoughtful birthday gift — the sky on their day, in the place that matters to them.”",
    "— Birthday gift",
  ],
  [
    "“A star map poster is a meaningful wedding gift — the night sky from the ceremony, the first dance, or the place where yes was said.”",
    "— Wedding gift",
  ],
  [
    "“New home, new chapter — a star map from the day you got the keys is a housewarming gift with a real story behind it.”",
    "— Housewarming",
  ],
  [
    "“Celebrate an anniversary with the sky from your wedding, first date, or the night you met — same stars, years later.”",
    "— Anniversary",
  ],
  [
    "“For a birth or adoption day, capture the sky the moment they arrived — a keepsake new parents can treasure.”",
    "— New baby",
  ],
  [
    "“Valentine’s or any day you want to say ‘I love you’ — a star map built around a moment only the two of you share.”",
    "— For someone special",
  ],
] as const;

export const HOME_REASON_PAGE_COUNT = HOME_REASON_CARD_KEYS.length / 2;

/** Prev: white circle, teal arrow (matches design: left control). */
export const REASON_CAROUSEL_ARROW_BTN_CLASS =
  "relative z-0 flex h-[54px] w-[54px] cursor-pointer items-center justify-center overflow-hidden rounded-full bg-white text-[#00373e] shadow-sm transition-colors duration-200 ease-out hover:bg-[#f4f4f2] active:bg-[#e8e8e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/25 lg:h-[65px] lg:w-[65px]";

/** Next: teal circle, white arrow (matches design: right control). */
export const REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS =
  "relative z-0 flex h-[54px] w-[54px] cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#00373e] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] active:bg-[#084a52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 lg:h-[65px] lg:w-[65px]";

const HOME_REASON_CARD_SHELL_BASE =
  "flex min-h-0 w-full max-w-full min-w-0 flex-col justify-between gap-4 rounded-[50px] p-8 sm:h-full sm:min-h-0 sm:shrink sm:self-stretch lg:rounded-[60px]";

/** Cycles: cream → dark → white (1-based “3rd card white”, then repeat). */
function homeReasonCardShellClass(cardIndex: number): string {
  switch (cardIndex % 3) {
    case 0:
      return `${HOME_REASON_CARD_SHELL_BASE} bg-[#f9e6d0]`;
    case 1:
      return `${HOME_REASON_CARD_SHELL_BASE} bg-[#00373e] text-white`;
    default:
      return `${HOME_REASON_CARD_SHELL_BASE} bg-white`;
  }
}

function homeReasonCardBodyClass(cardIndex: number): string {
  return cardIndex % 3 === 1
    ? "text-xl leading-[26px] tracking-[0.5px]"
    : "text-xl leading-[26px] tracking-[0.5px] text-[#00373e]";
}

function homeReasonCardAuthorClass(cardIndex: number): string {
  return cardIndex % 3 === 1 ? "text-xl tracking-[0.5px]" : "text-xl tracking-[0.5px] text-[#00373e]";
}

export const HOME_REASONS_ROW_LAYOUT_CLASS =
  "flex w-full flex-col items-stretch gap-5 sm:grid sm:grid-cols-2 sm:items-stretch sm:gap-5 sm:justify-items-stretch";

/** One carousel “page”: two full cards (fragment) so slide animations keep `> *` selectors. */
export const HomeReasonCardsRow = ({ pageIndex }: { pageIndex: number }) => {
  const reasonsOffset = pageIndex * 2;
  const cardKeys0 = HOME_REASON_CARD_KEYS[reasonsOffset];
  const cardKeys1 = HOME_REASON_CARD_KEYS[reasonsOffset + 1];

  if (!cardKeys0 || !cardKeys1) {
    throw new Error("Home reasons card index out of range");
  }

  const [reasonQuote0, reasonAuthor0] = cardKeys0;
  const [reasonQuote1, reasonAuthor1] = cardKeys1;

  return (
    <>
      <div className={homeReasonCardShellClass(reasonsOffset)}>
        <p className={homeReasonCardBodyClass(reasonsOffset)}>{reasonQuote0}</p>
        <p className={homeReasonCardAuthorClass(reasonsOffset)}>{reasonAuthor0}</p>
      </div>
      <div className={homeReasonCardShellClass(reasonsOffset + 1)}>
        <p className={homeReasonCardBodyClass(reasonsOffset + 1)}>{reasonQuote1}</p>
        <p className={homeReasonCardAuthorClass(reasonsOffset + 1)}>{reasonAuthor1}</p>
      </div>
    </>
  );
};
