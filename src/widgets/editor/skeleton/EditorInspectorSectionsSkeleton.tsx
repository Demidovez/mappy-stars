import { cn } from "@/shared/lib/utils";
import { Card, Skeleton } from "@/shared/ui";

import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import { INSPECTOR_SECTION_COUNT, INSPECTOR_SECTION_FIELD_COUNT } from "./editor-skeleton-constants";

export const EditorInspectorSectionsSkeleton = () => {
  return (
    <>
      {Array.from({ length: INSPECTOR_SECTION_COUNT }, (_, index) => (
        <Card
          aria-hidden
          className={cn("pointer-events-auto w-full shrink-0", EDITOR_PANEL_CARD_CLASS)}
          key={index}
          size="sm"
        >
          <div className="flex flex-col gap-4 px-4 py-4">
            <Skeleton className="h-4 w-24 rounded-md" />
            {Array.from({ length: INSPECTOR_SECTION_FIELD_COUNT }, (_, fieldIndex) => (
              <Skeleton className="h-9 w-full rounded-md" key={fieldIndex} />
            ))}
          </div>
        </Card>
      ))}
    </>
  );
};
