import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui";

import {
  TEMPLATE_PICKER_CARD_ACTION_CLASS,
  TEMPLATE_PICKER_CARD_BODY_CLASS,
  TEMPLATE_PICKER_CARD_PREVIEW_INSET_CLASS,
  TEMPLATE_PICKER_CARD_RADIUS_CLASS,
  TEMPLATE_PICKER_CARD_SURFACE_CLASS,
} from "./template-picker-grid";

type TemplatePickerCardSkeletonProps = {
  className?: string;
};

export const TemplatePickerCardSkeleton = ({ className }: TemplatePickerCardSkeletonProps) => {
  return (
    <article
      className={cn(
        "flex h-full w-full min-w-0 flex-col overflow-hidden",
        TEMPLATE_PICKER_CARD_RADIUS_CLASS,
        TEMPLATE_PICKER_CARD_SURFACE_CLASS,
        className,
      )}
    >
      <div className={TEMPLATE_PICKER_CARD_PREVIEW_INSET_CLASS}>
        <Skeleton aria-hidden className="aspect-3/4 w-full shrink-0 rounded-md" />
      </div>
      <div className={TEMPLATE_PICKER_CARD_BODY_CLASS}>
        <Skeleton aria-hidden className="h-5 w-3/4 rounded-md" />
        <Skeleton aria-hidden className="h-4 w-full rounded-md" />
        <Skeleton aria-hidden className="h-4 w-5/6 rounded-md" />
        <div className={TEMPLATE_PICKER_CARD_ACTION_CLASS}>
          <Skeleton aria-hidden className="h-10 w-full rounded-full" />
        </div>
      </div>
    </article>
  );
};
