import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";

import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

type InspectorSectionCardProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  title?: ReactNode;
  /** Optional control aligned to the right of the section title row (e.g. visibility). */
  titleEnd?: ReactNode;
};

export const InspectorSectionCard = ({
  children,
  className,
  contentClassName,
  title,
  titleEnd,
}: InspectorSectionCardProps) => {
  return (
    <Card className={cn("pointer-events-auto w-full shrink-0", EDITOR_PANEL_CARD_CLASS, className)} size="sm">
      <div className={cn("flex flex-col px-4 py-4", contentClassName)}>
        {title !== undefined ? (
          <div className="mb-2 flex min-h-7 items-center justify-between gap-2">
            <h3 className="min-w-0 font-sans text-sm font-semibold leading-none text-foreground">{title}</h3>
            {titleEnd !== null && titleEnd !== undefined ? (
              <div className="flex shrink-0 items-center">{titleEnd}</div>
            ) : null}
          </div>
        ) : null}
        <div className={cn("flex flex-col gap-4", title === undefined && "contents")}>{children}</div>
      </div>
    </Card>
  );
};
