import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";

import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

type InspectorSectionCardProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  title?: ReactNode;
};

export const InspectorSectionCard = ({ children, className, contentClassName, title }: InspectorSectionCardProps) => {
  return (
    <Card className={cn("pointer-events-auto w-full shrink-0", EDITOR_PANEL_CARD_CLASS, className)} size="sm">
      <div className={cn("flex flex-col gap-4 px-4 py-4", contentClassName)}>
        {title !== undefined ? (
          <h3 className="font-sans text-sm font-semibold leading-none text-foreground">{title}</h3>
        ) : null}
        {children}
      </div>
    </Card>
  );
};
