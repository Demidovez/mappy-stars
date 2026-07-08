import { type ReactNode, useEffect, useRef } from "react";

import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";

import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import type { InspectorSectionId } from "./inspector-section-targets";

const INSPECTOR_SECTION_SHAKE_CLASS = "animate-inspector-section-shake";

type InspectorSectionCardProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  highlightRequestId?: null | number;
  sectionId?: InspectorSectionId;
  title?: ReactNode;
  /** Optional control aligned to the right of the section title row (e.g. visibility). */
  titleEnd?: ReactNode;
  onSectionRefChange?: (sectionId: InspectorSectionId, node: HTMLDivElement | null) => void;
};

export const InspectorSectionCard = ({
  children,
  className,
  contentClassName,
  highlightRequestId = null,
  sectionId,
  title,
  titleEnd,
  onSectionRefChange,
}: InspectorSectionCardProps) => {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (highlightRequestId === null) {
      return;
    }

    const titleNode = titleRef.current;

    if (titleNode === null) {
      return;
    }

    titleNode.classList.remove(INSPECTOR_SECTION_SHAKE_CLASS);
    void titleNode.offsetWidth;
    titleNode.classList.add(INSPECTOR_SECTION_SHAKE_CLASS);

    const handleAnimationEnd = () => {
      titleNode.classList.remove(INSPECTOR_SECTION_SHAKE_CLASS);
    };

    titleNode.addEventListener("animationend", handleAnimationEnd, { once: true });

    return () => {
      titleNode.removeEventListener("animationend", handleAnimationEnd);
      titleNode.classList.remove(INSPECTOR_SECTION_SHAKE_CLASS);
    };
  }, [highlightRequestId]);

  const handleRootRef = (node: HTMLDivElement | null) => {
    if (sectionId !== undefined && onSectionRefChange !== undefined) {
      onSectionRefChange(sectionId, node);
    }
  };

  return (
    <Card
      className={cn("pointer-events-auto w-full shrink-0", EDITOR_PANEL_CARD_CLASS, className)}
      ref={sectionId !== undefined ? handleRootRef : undefined}
      size="sm"
    >
      <div className={cn("flex flex-col px-4 py-4", contentClassName)}>
        {title !== undefined ? (
          <div className="mb-2 flex min-h-7 items-center justify-between gap-2">
            <h3 className="min-w-0 font-sans text-sm font-semibold leading-none text-foreground" ref={titleRef}>
              {title}
            </h3>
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
