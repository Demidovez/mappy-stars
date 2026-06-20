import { Plus } from "lucide-react";
import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";

import { AccentButton } from "./AccentButton";
import { ResourceExampleThumb } from "./ResourceExampleThumb";

export type ResourceExampleCardData = {
  desc: string;
  img: string;
  preLine: boolean;
  title: string;
};

type ResourceExampleCardProps = {
  card: ResourceExampleCardData;
  className?: string;
  style?: React.CSSProperties;
  onOpenExample: (src: string) => void;
};

export const ResourceExampleCard = ({ card, className = "", onOpenExample, style }: ResourceExampleCardProps) => {
  const { t } = useLocale();
  const handleNoOp = useCallback(() => {}, []);

  return (
    <article
      className={`flex min-h-[404px] shrink-0 flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10 ${className}`}
      style={style}
    >
      <h3 className="text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">{t(card.title)}</h3>
      <p
        className={`mt-4 line-clamp-3 h-[78px] text-lg leading-[26px] tracking-[0.5px] text-[#00373e]${
          card.preLine ? " whitespace-pre-line" : ""
        }`}
      >
        {t(card.desc)}
      </p>
      <ResourceExampleThumb onOpen={onOpenExample} openLabel={t("homeAriaOpenExamplePreview")} src={card.img} />
      <div className="mt-8 flex justify-center">
        <AccentButton bg="#efc01d" onClick={handleNoOp}>
          <Plus aria-hidden className="size-5 shrink-0" strokeWidth={2.25} />
          {t("homeBtnUse")}
        </AccentButton>
      </div>
    </article>
  );
};
