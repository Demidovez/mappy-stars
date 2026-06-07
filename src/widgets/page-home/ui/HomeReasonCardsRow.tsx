import { useLocale } from "@/shared/lib/i18n";

const HOME_REASON_CARD_KEYS = [
  ["homeTestimonial1", "homeTestimonial1Author"],
  ["homeTestimonial2", "homeTestimonial2Author"],
  ["homeTestimonial3", "homeTestimonial3Author"],
  ["homeTestimonial4", "homeTestimonial4Author"],
  ["homeTestimonial5", "homeTestimonial5Author"],
  ["homeTestimonial6", "homeTestimonial6Author"],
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
  const { t } = useLocale();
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
        <p className={homeReasonCardBodyClass(reasonsOffset)}>{t(reasonQuote0)}</p>
        <p className={homeReasonCardAuthorClass(reasonsOffset)}>{t(reasonAuthor0)}</p>
      </div>
      <div className={homeReasonCardShellClass(reasonsOffset + 1)}>
        <p className={homeReasonCardBodyClass(reasonsOffset + 1)}>{t(reasonQuote1)}</p>
        <p className={homeReasonCardAuthorClass(reasonsOffset + 1)}>{t(reasonAuthor1)}</p>
      </div>
    </>
  );
};
