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
  posterHeight: number;
  posterWidth: number;
  user: ApiUser | null;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  t: (key: string) => string;
};

/** Renders the per-type multi-edit fields for non-image, non-canvas-frame selections (or the mixed hint). */
const InspectorMultiNonImageFields = ({
  elements,
  layerType,
  mixedHint,
  onConfigChange,
  sameType,
}: {
  elements: EditorElement[];
  layerType: EditorElement["type"] | undefined;
  mixedHint: string;
  sameType: boolean;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}) => {
  if (!sameType) {
    return <p className="text-sm text-muted-foreground">{mixedHint}</p>;
  }

  switch (layerType) {
    case "star-map":
      return <StarMapFieldsMulti elements={elements as StarMapElement[]} onConfigChange={onConfigChange} />;
    case "date":
      return <DateFieldsMulti elements={elements as DateElement[]} onConfigChange={onConfigChange} />;
    case "divider":
      return <DividerFieldsMulti elements={elements as DividerElement[]} onConfigChange={onConfigChange} />;
    case "text":
      return <TextFieldsMulti elements={elements as TextElement[]} onConfigChange={onConfigChange} />;
    case "coordinates":
      return <CoordinatesFieldsMulti elements={elements as CoordinatesElement[]} onConfigChange={onConfigChange} />;
    // Image fields render after a separator, canvas-frame in its own branch.
    case "canvas-frame":
    case "image":
    case undefined:
      return null;
  }
};

export const InspectorMultiSelectionBlock = ({
  elements,
  posterWidth,
  posterHeight,
  user,
  t,
  onClearSelection,
  onElementChange,
  onConfigChange,
}: InspectorMultiSelectionBlockProps) => {
  const firstElement = elements[0];
  const sameType = firstElement !== undefined && elements.every((e) => e.type === firstElement.type);
  const layerType = firstElement?.type;

  const handleClearSelection = useCallback(() => {
    onClearSelection();
  }, [onClearSelection]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 px-4">
        <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-2">
          <Button
            aria-label={t("inspectorClearSelectionAria")}
            className="size-8 shrink-0"
            onClick={handleClearSelection}
            size="icon"
            type="button"
            variant="secondary"
          >
            <ArrowLeftIcon aria-hidden className="size-4" />
          </Button>
          <h3 className="font-semibold leading-none text-foreground">{t("inspectorMultipleSelectionTitle")}</h3>
          <Badge className="tabular-nums" variant="secondary">
            {elements.length}
          </Badge>
        </div>
      </div>

      {layerType !== "canvas-frame" ? (
        <>
          <InspectorMultiLayoutFields
            elements={elements}
            layerType={layerType}
            onElementChange={onElementChange}
            posterHeight={posterHeight}
            posterWidth={posterWidth}
            t={t}
          />

          <div className="flex flex-col gap-4 px-4">
            <InspectorMultiNonImageFields
              elements={elements}
              layerType={layerType}
              mixedHint={t("inspectorMultiMixedTypesHint")}
              onConfigChange={onConfigChange}
              sameType={sameType}
            />
          </div>

          {sameType && layerType === "image" ? (
            <>
              <Separator />
              <div className="flex flex-col gap-4 px-4">
                <ImageFieldsMulti elements={elements as ImageElement[]} onConfigChange={onConfigChange} user={user} />
              </div>
            </>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col gap-4 px-4">
          {sameType ? (
            <CanvasFrameFieldsMulti elements={elements as CanvasFrameElement[]} onConfigChange={onConfigChange} />
          ) : null}

          {!sameType ? <p className="text-sm text-muted-foreground">{t("inspectorMultiMixedTypesHint")}</p> : null}
        </div>
      )}
    </div>
  );
};
