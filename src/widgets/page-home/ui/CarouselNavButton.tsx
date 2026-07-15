import { ArrowLeft, ArrowRight } from "lucide-react";

import { REASON_CAROUSEL_ARROW_BTN_CLASS, REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS } from "./HomeReasonCardsRow";

type CarouselNavButtonProps = {
  direction: "next" | "prev";
  label: string;
  onClick: () => void;
};

export const CarouselNavButton = ({ direction, label, onClick }: CarouselNavButtonProps) => {
  const isPrev = direction === "prev";
  const Icon = isPrev ? ArrowLeft : ArrowRight;

  return (
    <button
      aria-controls="resource-examples-carousel"
      aria-label={label}
      className={`${isPrev ? REASON_CAROUSEL_ARROW_BTN_CLASS : REASON_CAROUSEL_ARROW_BTN_NEXT_CLASS} shrink-0`}
      onClick={onClick}
      type="button"
    >
      <Icon aria-hidden className="relative z-1 size-[17px] shrink-0 lg:size-5" strokeWidth={1.75} />
    </button>
  );
};
