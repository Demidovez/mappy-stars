import { ArrowLeftIcon } from "lucide-react";
import { useCallback } from "react";

import { Badge, Button, Separator } from "@/shared/ui";

import { CanvasFrameFieldsMulti } from "./fields/CanvasFrameFieldsMulti";
import { CoordinatesFieldsMulti } from "./fields/CoordinatesFieldsMulti";
import { DateFieldsMulti } from "./fields/DateFieldsMulti";
import { DividerFieldsMulti } from "./fields/DividerFieldsMulti";
import { ImageFieldsMulti } from "./fields/ImageFieldsMulti";
import { StarMapFieldsMulti } from "./fields/StarMapFieldsMulti";
import { TextFieldsMulti } from "./fields/TextFieldsMulti";
import { InspectorMultiLayoutFields } from "./InspectorMultiLayoutFields";

import type {
  CanvasFrameElement,
  CoordinatesElement,
  DateElement,
  DividerElement,
  EditorElement,
  ImageElement,
  StarMapElement,
  TextElement,
} from "@/entities/project";
import type { ApiUser } from "@/shared/api";

type InspectorMultiSelectionBlockProps = {
  elements: EditorElement[];
  posterWidth: number;
  posterHeight: number;
  user: ApiUser | null;
  t: (key: string) => string;
  onClearSelection: () => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function InspectorMultiSelectionBlock({
  elements,
  posterWidth,
  posterHeight,
  user,
  t,
  onClearSelection,
  onElementChange,
  onConfigChange,
}: InspectorMultiSelectionBlockProps) {
  const firstElement = elements[0];
  const sameType = firstElement != null && elements.every((e) => e.type === firstElement.type);
  const layerType = firstElement?.type;

  const handleClearSelection = useCallback(() => {
    onClearSelection();
  }, [onClearSelection]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 px-4">
        <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-8 shrink-0"
            aria-label={t("inspectorClearSelectionAria")}
            onClick={handleClearSelection}
          >
            <ArrowLeftIcon className="size-4" aria-hidden />
          </Button>
          <h3 className="font-semibold leading-none text-foreground">{t("inspectorMultipleSelectionTitle")}</h3>
          <Badge variant="secondary" className="tabular-nums">
            {elements.length}
          </Badge>
        </div>
      </div>

      {layerType !== "canvas-frame" ? (
        <>
          <InspectorMultiLayoutFields
            elements={elements}
            posterWidth={posterWidth}
            posterHeight={posterHeight}
            layerType={layerType}
            onElementChange={onElementChange}
            t={t}
          />

          <div className="flex flex-col gap-4 px-4">
            {sameType && layerType === "star-map" ? (
              <StarMapFieldsMulti elements={elements as StarMapElement[]} onConfigChange={onConfigChange} />
            ) : null}
            {sameType && layerType === "date" ? (
              <DateFieldsMulti elements={elements as DateElement[]} onConfigChange={onConfigChange} />
            ) : null}
            {sameType && layerType === "divider" ? (
              <DividerFieldsMulti elements={elements as DividerElement[]} onConfigChange={onConfigChange} />
            ) : null}
            {sameType && layerType === "text" ? (
              <TextFieldsMulti elements={elements as TextElement[]} onConfigChange={onConfigChange} />
            ) : null}
            {sameType && layerType === "coordinates" ? (
              <CoordinatesFieldsMulti elements={elements as CoordinatesElement[]} onConfigChange={onConfigChange} />
            ) : null}

            {!sameType ? <p className="text-sm text-muted-foreground">{t("inspectorMultiMixedTypesHint")}</p> : null}
          </div>

          {sameType && layerType === "image" ? (
            <>
              <Separator />
              <div className="flex flex-col gap-4 px-4">
                <ImageFieldsMulti elements={elements as ImageElement[]} user={user} onConfigChange={onConfigChange} />
              </div>
            </>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col gap-4 px-4">
          {sameType && layerType === "canvas-frame" ? (
            <CanvasFrameFieldsMulti elements={elements as CanvasFrameElement[]} onConfigChange={onConfigChange} />
          ) : null}

          {!sameType ? <p className="text-sm text-muted-foreground">{t("inspectorMultiMixedTypesHint")}</p> : null}
        </div>
      )}
    </div>
  );
}
