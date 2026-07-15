import { Plus } from "lucide-react";
import { useCallback } from "react";

import { type HOME_FAQ_ITEMS } from "@/shared/lib/home-faq";
import { trackUmamiEvent } from "@/shared/lib/umami";

type FaqItemProps = {
  readonly answerKey: (typeof HOME_FAQ_ITEMS)[number][1];
  readonly questionKey: (typeof HOME_FAQ_ITEMS)[number][0];
};

export const FaqItem = ({ questionKey, answerKey }: FaqItemProps) => {
  const handleToggle = useCallback(
    (event: React.SyntheticEvent<HTMLDetailsElement>) => {
      if (event.currentTarget.open) {
        trackUmamiEvent("faq_expand", { question_key: questionKey });
      }
    },
    [questionKey],
  );

  return (
    <details
      className="group rounded-[30px] bg-white px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
      onToggle={handleToggle}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl text-lg font-medium tracking-[0.5px] text-[#00373e]">
        <span>{questionKey}</span>
        <Plus
          aria-hidden
          className="h-[29px] w-[29px] shrink-0 text-[#00373e] transition-transform duration-200 ease-out group-open:rotate-45"
          strokeWidth={1.75}
        />
      </summary>
      <p className="mt-3 text-base leading-relaxed text-[#00373e]/80">{answerKey}</p>
    </details>
  );
};
