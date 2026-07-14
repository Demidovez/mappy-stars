import { Plus } from "lucide-react";
import { useCallback } from "react";

import { AccentButton } from "./AccentButton";
import { ResourceExampleThumb } from "./ResourceExampleThumb";

export type ResourceExampleCardData = {
  desc: string;
  img: string;
  preLine: boolean;
  previewImg: string;
  templateId: string;
  title: string;
};

type ResourceExampleCardProps = {
  card: ResourceExampleCardData;
  className?: string;
  createPending?: boolean;
  style?: React.CSSProperties;
  onCreateFromTemplate: (templateId: string) => void;
  onOpenExample: (src: string) => void;
};

export const ResourceExampleCard = ({
  card,
  className = "",
  createPending = false,
  onCreateFromTemplate,
  onOpenExample,
  style,
}: ResourceExampleCardProps) => {
  const handleCreate = useCallback(() => {
    onCreateFromTemplate(card.templateId);
  }, [card.templateId, onCreateFromTemplate]);

  return (
    <article
      className={`flex min-h-[404px] shrink-0 flex-col rounded-[50px] bg-white p-8 text-center lg:rounded-[59px] lg:p-10 ${className}`}
      style={style}
    >
      <h3 className="truncate text-2xl font-semibold tracking-[0.5px] text-[#00373e] lg:text-[30px]">{card.title}</h3>
      <p
        className={`mt-4 line-clamp-3 h-[78px] text-lg leading-[26px] tracking-[0.5px] text-[#00373e]${
          card.preLine ? " whitespace-pre-line" : ""
        }`}
      >
        {card.desc}
      </p>
      <ResourceExampleThumb
        onOpen={onOpenExample}
        openLabel="View full size"
        previewSrc={card.previewImg}
        src={card.img}
      />
      <div className="mt-8 flex justify-center">
        <AccentButton bg="#efc01d" disabled={createPending} onClick={handleCreate}>
          <Plus aria-hidden className="size-5 shrink-0" strokeWidth={2.25} />
          Create
        </AccentButton>
      </div>
    </article>
  );
};
